import { NextResponse } from "next/server";
import { z } from "zod";
import { readSecret } from "@/lib/server/bindings";
import { getDatabase } from "@/lib/server/database";
import { launchReflexCandidate, type ReflexCandidateSpec } from "@/lib/server/reflex";

const suiteSchema = z.enum(["schema", "citations", "pedagogy", "safety", "accessibility", "cost", "latency", "regression", "typecheck", "unit", "browser", "build"]);
const candidateSchema = z.object({
  kind: z.enum(["quest", "model-config", "ui-repair", "code"]),
  baseCommit: z.string().regex(/^[0-9a-f]{40}$/),
  aggregateEvidence: z.record(z.string(), z.union([z.string().max(200), z.number(), z.boolean()])),
  allowedFiles: z.array(z.string().min(1).max(180)).min(1).max(40),
  approvedSkills: z.array(z.string().min(1).max(100)).max(20).default([]),
  approvedSources: z.array(z.string().url()).max(30).default([]),
  requiredSuites: z.array(suiteSchema).min(3).max(12),
  requestedOutput: z.string().min(10).max(1200),
  releaseTarget: z.string().min(1).max(120),
  skillIds: z.array(z.string().min(1).max(120)).min(1).max(12),
});

const immutablePaths = ["tests/holdouts", "tests/safety", "forge/scorers", ".github/workflows", "drizzle", "app/api/forge"];

export async function POST(request: Request) {
  const parsed = candidateSchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: "Invalid CandidateSpec", issues: parsed.error.issues.map((issue) => issue.path.join(".")) }, { status: 400 });
  if (parsed.data.allowedFiles.some((path) => immutablePaths.some((locked) => path === locked || path.startsWith(`${locked}/`)))) {
    return NextResponse.json({ error: "CandidateSpec attempts to modify protected evaluation or release files" }, { status: 400 });
  }

  const id = crypto.randomUUID();
  const reviewerId = readSecret("FORGE_REVIEWER_ID");
  const platformActor = request.headers.get("oai-authenticated-user-id");
  const remoteAuthorized = Boolean(readSecret("ENABLE_REMOTE_FORGE") === "1" && reviewerId && platformActor === reviewerId);
  const spec: ReflexCandidateSpec = { id, ...parsed.data };
  let mode: "configuration-required" | "reflex" | "runloop" = "configuration-required";
  let runloopDevboxId: string | null = null;
  let status: "blocked_configuration" | "running" | "failed" = "blocked_configuration";
  let evaluation: Record<string, unknown> = {
    spec,
    gates: Object.fromEntries(parsed.data.requiredSuites.map((suite) => [suite, "pending"])),
    publication: "blocked-pending-human",
    note: "Configure an allowlisted reviewer plus Reflex or Runloop credentials to launch the candidate.",
  };

  if (remoteAuthorized && readSecret("REFLEX_API_KEY")) {
    try {
      const reflex = await launchReflexCandidate(spec);
      if (!reflex) throw new Error("Reflex is not configured");
      mode = "reflex";
      status = "running";
      runloopDevboxId = reflex.devboxId;
      evaluation = { ...evaluation, note: "Reflex session launched; it may propose a branch and PR but cannot merge or publish.", reflexAgentId: reflex.agentId, reflexStreamId: reflex.streamId, reflexStatus: reflex.status };
    } catch (error) {
      status = "failed";
      evaluation = { ...evaluation, note: error instanceof Error ? error.message.slice(0, 300) : "Reflex launch failed" };
    }
  } else if (remoteAuthorized && readSecret("RUNLOOP_API_KEY") && (readSecret("RUNLOOP_FORGE_DEVBOX_ID") || readSecret("RUNLOOP_BLUEPRINT_ID"))) {
    try {
      const { RunloopSDK } = await import("@runloop/api-client");
      const runloop = new RunloopSDK({ bearerToken: readSecret("RUNLOOP_API_KEY")!, timeout: 30_000, maxRetries: 1 });
      const axon = await runloop.axon.create({ name: `atelier-candidate-${id.slice(0, 8)}` });
      const configuredDevboxId = readSecret("RUNLOOP_FORGE_DEVBOX_ID");
      const devbox = configuredDevboxId
        ? runloop.devbox.fromId(configuredDevboxId)
        : await runloop.devbox.createFromBlueprintId(readSecret("RUNLOOP_BLUEPRINT_ID")!, { name: `atelier-candidate-${id.slice(0, 8)}`, metadata: { candidate_id: id, data_class: "aggregate-only", publish_authority: "none", axon_id: axon.id }, launch_parameters: { resource_size_request: "CUSTOM_SIZE", custom_cpu_cores: 8, custom_gb_memory: 32, custom_disk_size: 64, keep_alive_time_seconds: 3600 } });
      runloopDevboxId = devbox.id;
      await axon.publish({ event_type: "candidate_started", origin: "USER_EVENT", payload: JSON.stringify({ candidateId: id, kind: spec.kind, baseCommit: spec.baseCommit, dataClass: "aggregate-only" }), source: "living-atelier-review-studio" });
      const workspace = (readSecret("RUNLOOP_WORKSPACE_DIR") || "/workspace/MDM").replaceAll("'", "");
      const execution = await devbox.cmd.execAsync(`cd '${workspace}' && git diff --exit-code '${spec.baseCommit}' -- tests/holdouts tests/safety forge/scorers && pnpm typecheck && pnpm test && pnpm build`, { shell_name: `atelier-${id.slice(0, 8)}` });
      mode = "runloop";
      status = "running";
      evaluation = { ...evaluation, note: "Runloop deterministic evaluation launched. Generation requires Reflex configuration.", executionId: execution.executionId, axonId: axon.id };
    } catch (error) {
      status = "failed";
      evaluation = { ...evaluation, note: error instanceof Error ? error.message.slice(0, 300) : "Runloop launch failed" };
    }
  }

  const database = await getDatabase();
  if (database) {
    await database.prepare("INSERT INTO candidate_releases (id, parent_version, skill_id, status, mode, runloop_devbox_id, source_manifest_json, evaluation_json, reviewer_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)")
      .bind(id, parsed.data.baseCommit, parsed.data.skillIds[0], status, mode, runloopDevboxId, JSON.stringify(parsed.data.approvedSources.map((url) => ({ url, use: "approved-candidate-source" }))), JSON.stringify(evaluation), null, new Date().toISOString()).run();
  }
  return NextResponse.json({ id, mode, runloopDevboxId, status, evaluation, publishable: false }, { status: 201 });
}
