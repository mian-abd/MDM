import { NextResponse } from "next/server";
import { readSecret } from "@/lib/server/bindings";
import { getDatabase } from "@/lib/server/database";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const database = await getDatabase();
  if (!database) return NextResponse.json({ error: "Candidate persistence is unavailable" }, { status: 503 });
  const candidate = await database
    .prepare("SELECT id, status, mode, runloop_devbox_id, evaluation_json, created_at FROM candidate_releases WHERE id = ? LIMIT 1")
    .bind(id)
    .first<{ id: string; status: string; mode: string; runloop_devbox_id: string | null; evaluation_json: string; created_at: string }>();
  if (!candidate) return NextResponse.json({ error: "Candidate not found" }, { status: 404 });

  const evaluation = JSON.parse(candidate.evaluation_json) as Record<string, unknown>;
  if (candidate.status !== "running" || candidate.mode !== "runloop" || !candidate.runloop_devbox_id || typeof evaluation.executionId !== "string") {
    return NextResponse.json({ ...candidate, evaluation, publishable: false });
  }

  const apiKey = readSecret("RUNLOOP_API_KEY");
  if (!apiKey) return NextResponse.json({ ...candidate, evaluation: { ...evaluation, note: "Runloop status cannot be read without its server secret." }, publishable: false });

  try {
    const { RunloopSDK } = await import("@runloop/api-client");
    const runloop = new RunloopSDK({ bearerToken: apiKey, timeout: 20_000, maxRetries: 1 });
    const execution = await runloop.api.devboxes.executions.retrieve(candidate.runloop_devbox_id, evaluation.executionId, { last_n: "80" });
    if (execution.status === "completed") {
      const passed = execution.exit_status === 0;
      const nextStatus = passed ? "awaiting_review" : "failed";
      const nextEvaluation = {
        schema: passed ? "pass" : "fail",
        sources: passed ? "pass" : "fail",
        pedagogyHoldout: passed ? "pass" : "fail",
        accessibility: passed ? "pass" : "fail",
        childSafety: passed ? "pass" : "fail",
        publication: "blocked-pending-human",
        executionId: evaluation.executionId,
        axonId: evaluation.axonId,
        exitStatus: execution.exit_status,
        logTail: `${execution.stdout ?? ""}\n${execution.stderr ?? ""}`.slice(-6000),
      };
      await database.prepare("UPDATE candidate_releases SET status = ?, evaluation_json = ? WHERE id = ?").bind(nextStatus, JSON.stringify(nextEvaluation), id).run();
      if (typeof evaluation.axonId === "string") {
        const axon = runloop.axon.fromId(evaluation.axonId);
        await axon.publish({ event_type: "candidate_completed", origin: "AGENT_EVENT", payload: JSON.stringify({ candidateId: id, passed, exitStatus: execution.exit_status }), source: "atelier-forge-runner" });
      }
      return NextResponse.json({ id, status: nextStatus, mode: candidate.mode, evaluation: nextEvaluation, publishable: false });
    }
    return NextResponse.json({ id, status: execution.status, mode: candidate.mode, evaluation, publishable: false });
  } catch (error) {
    return NextResponse.json({ ...candidate, evaluation: { ...evaluation, note: error instanceof Error ? error.message.slice(0, 300) : "Status check failed" }, publishable: false });
  }
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const reviewerId = readSecret("FORGE_REVIEWER_ID");
  const platformActor = request.headers.get("oai-authenticated-user-id");
  if (!reviewerId || platformActor !== reviewerId) return NextResponse.json({ error: "Reviewer authorization required" }, { status: 403 });
  const body = await request.json() as { decision?: unknown };
  if (body.decision !== "approved" && body.decision !== "rejected") return NextResponse.json({ error: "Invalid review decision" }, { status: 400 });
  const { id } = await context.params;
  const database = await getDatabase();
  if (!database) return NextResponse.json({ error: "Candidate persistence is unavailable" }, { status: 503 });
  const candidate = await database.prepare("SELECT status, evaluation_json FROM candidate_releases WHERE id = ? LIMIT 1").bind(id).first<{ status: string; evaluation_json: string }>();
  if (!candidate) return NextResponse.json({ error: "Candidate not found" }, { status: 404 });
  if (candidate.status !== "awaiting_review") return NextResponse.json({ error: "Candidate has not passed the remote gates" }, { status: 409 });
  const evaluation = JSON.parse(candidate.evaluation_json) as Record<string, unknown>;
  const required = ["schema", "sources", "pedagogyHoldout", "accessibility", "childSafety"];
  if (!required.every((gate) => evaluation[gate] === "pass")) return NextResponse.json({ error: "A required gate has not passed" }, { status: 409 });
  await database.prepare("UPDATE candidate_releases SET status = ?, reviewer_id = ? WHERE id = ?").bind(body.decision, platformActor, id).run();
  return NextResponse.json({ id, status: body.decision, publishable: false, publication: "blocked-separate-action-required" });
}
