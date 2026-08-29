import { NextResponse } from "next/server";
import { z } from "zod";
import { readSecret } from "@/lib/server/bindings";
import { getDatabase } from "@/lib/server/database";

const candidateSchema = z.object({
  skillId: z.literal("systems.signal-pathway"),
  reason: z.literal("aggregate-hint-gap"),
});

const sourceManifest = [{
  title: "NASA Space Communications and Navigation",
  url: "https://www.nasa.gov/directorates/somd/space-communications-navigation-program/",
  use: "fact-checking only",
  license: "linked authoritative source; candidate wording must remain original",
}];

export async function POST(request: Request) {
  const parsed = candidateSchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: "Invalid candidate specification" }, { status: 400 });

  const id = crypto.randomUUID();
  const apiKey = readSecret("RUNLOOP_API_KEY");
  const blueprintId = readSecret("RUNLOOP_BLUEPRINT_ID");
  const configuredDevboxId = readSecret("RUNLOOP_FORGE_DEVBOX_ID");
  const reviewerId = readSecret("FORGE_REVIEWER_ID");
  const platformActor = request.headers.get("oai-authenticated-user-id");
  const remoteEnabled = readSecret("ENABLE_REMOTE_FORGE") === "1";
  const remoteAuthorized = Boolean(remoteEnabled && apiKey && (configuredDevboxId || blueprintId) && reviewerId && platformActor === reviewerId);

  let mode: "configuration-required" | "runloop" = "configuration-required";
  let runloopDevboxId: string | null = null;
  let status: "blocked_configuration" | "running" | "failed" = "blocked_configuration";
  let evaluation: Record<string, unknown> = {
    schema: "pending",
    sources: "pending",
    pedagogyHoldout: "pending",
    accessibility: "pending",
    childSafety: "pending",
    publication: "blocked-pending-human",
    note: "A reproducible Runloop execution has not run. Configure the reviewer allowlist, API key, and devbox or blueprint.",
  };

  if (remoteAuthorized) {
    try {
      const { RunloopSDK } = await import("@runloop/api-client");
      const runloop = new RunloopSDK({ bearerToken: apiKey!, timeout: 30_000, maxRetries: 1 });
      const axon = await runloop.axon.create({ name: `atelier-candidate-${id.slice(0, 8)}` });
      const devbox = configuredDevboxId
        ? runloop.devbox.fromId(configuredDevboxId)
        : await runloop.devbox.createFromBlueprintId(blueprintId!, {
            name: `atelier-candidate-${id.slice(0, 8)}`,
            metadata: { candidate_id: id, data_class: "aggregate-only", publish_authority: "none", axon_id: axon.id },
            launch_parameters: { resource_size_request: "CUSTOM_SIZE", custom_cpu_cores: 8, custom_gb_memory: 32, custom_disk_size: 64, keep_alive_time_seconds: 3600 },
          });
      runloopDevboxId = devbox.id;
      await axon.publish({ event_type: "candidate_started", origin: "USER_EVENT", payload: JSON.stringify({ candidateId: id, skillId: parsed.data.skillId, dataClass: "aggregate-only" }), source: "living-atelier-review-studio" });
      const workspace = readSecret("RUNLOOP_WORKSPACE_DIR") || "/workspace/cerebrum-atelier";
      const execution = await devbox.cmd.execAsync(`cd '${workspace.replaceAll("'", "")}' && pnpm typecheck && pnpm test && pnpm build`, { shell_name: `atelier-${id.slice(0, 8)}` });
      mode = "runloop";
      status = "running";
      evaluation = { schema: "running", sources: "running", pedagogyHoldout: "running", accessibility: "running", childSafety: "running", publication: "blocked-pending-human", executionId: execution.executionId, axonId: axon.id };
    } catch (error) {
      status = "failed";
      evaluation = { ...evaluation, note: error instanceof Error ? error.message.slice(0, 300) : "Runloop launch failed" };
    }
  }

  const database = await getDatabase();
  if (database) {
    await database.prepare("INSERT INTO candidate_releases (id, parent_version, skill_id, status, mode, runloop_devbox_id, source_manifest_json, evaluation_json, reviewer_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)").bind(id, "lost-brain-signal@1.1.0", parsed.data.skillId, status, mode, runloopDevboxId, JSON.stringify(sourceManifest), JSON.stringify(evaluation), null, new Date().toISOString()).run();
  }
  return NextResponse.json({ id, mode, runloopDevboxId, status, evaluation, publishable: false }, { status: 201 });
}
