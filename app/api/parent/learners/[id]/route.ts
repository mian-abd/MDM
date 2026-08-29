import { NextResponse } from "next/server";
import { getDatabase, parentActor } from "@/lib/server/database";
import { bindings } from "@/lib/server/bindings";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const database = await getDatabase();
  if (!database) return NextResponse.json({ learner: { id }, sessions: [], events: [], skills: [], persistence: "ephemeral" });
  const parentId = parentActor(request);
  if (!parentId) return NextResponse.json({ error: "Parent session required" }, { status: 401 });
  const learner = await database.prepare("SELECT id, display_name, created_at FROM learners WHERE id = ? AND parent_id = ?").bind(id, parentId).first();
  if (!learner) return NextResponse.json({ error: "Learner not found" }, { status: 404 });
  const [sessions, events, skills, portfolio, evidence, worldMemory] = await database.batch([
    database.prepare("SELECT id, quest_id, quest_version, status, created_at FROM sessions WHERE learner_id = ? AND parent_id = ?").bind(id, parentId),
    database.prepare("SELECT session_id, quest_version, verb, object, result_json, created_at, schema_version FROM session_events WHERE learner_id = ? AND parent_id = ?").bind(id, parentId),
    database.prepare("SELECT skill_id, probability_mastery, uncertainty, evidence_count, last_observation, review_date, model_version FROM learner_skills WHERE learner_id = ? AND parent_id = ?").bind(id, parentId),
    database.prepare("SELECT id, quest_version, title, created_at FROM portfolio_artifacts WHERE learner_id = ? AND parent_id = ?").bind(id, parentId),
    database.prepare("SELECT id, session_id, skill_id, evidence_type, quality, payload_json, created_at FROM learner_evidence WHERE learner_id = ? AND parent_id = ? ORDER BY created_at ASC").bind(id, parentId),
    database.prepare("SELECT quest_id, state_json, version, updated_at FROM world_memories WHERE learner_id = ? AND parent_id = ?").bind(id, parentId),
  ]);
  return NextResponse.json({ learner, sessions: sessions.results, events: events.results, skills: skills.results, portfolio: portfolio.results, evidence: evidence.results, worldMemory: worldMemory.results });
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const database = await getDatabase();
  if (!database) return NextResponse.json({ deleted: false, persistence: "ephemeral" }, { status: 503 });
  const parentId = parentActor(request);
  if (!parentId) return NextResponse.json({ error: "Parent session required" }, { status: 401 });
  const artifacts = await database.prepare("SELECT object_key FROM portfolio_artifacts WHERE learner_id = ? AND parent_id = ?").bind(id, parentId).all<{ object_key: string }>();
  const bucket = bindings().FILES;
  if (bucket) await Promise.all(artifacts.results.map((artifact) => bucket.delete(artifact.object_key)));
  await database.batch([
    database.prepare("DELETE FROM session_events WHERE learner_id = ? AND parent_id = ?").bind(id, parentId),
    database.prepare("DELETE FROM learner_skills WHERE learner_id = ? AND parent_id = ?").bind(id, parentId),
    database.prepare("DELETE FROM learner_evidence WHERE learner_id = ? AND parent_id = ?").bind(id, parentId),
    database.prepare("DELETE FROM world_memories WHERE learner_id = ? AND parent_id = ?").bind(id, parentId),
    database.prepare("DELETE FROM portfolio_artifacts WHERE learner_id = ? AND parent_id = ?").bind(id, parentId),
    database.prepare("DELETE FROM sessions WHERE learner_id = ? AND parent_id = ?").bind(id, parentId),
    database.prepare("DELETE FROM learners WHERE id = ? AND parent_id = ?").bind(id, parentId),
  ]);
  return NextResponse.json({ deleted: true, backupExpiryDays: 30 });
}
