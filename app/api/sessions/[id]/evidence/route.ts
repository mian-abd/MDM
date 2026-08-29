import { NextResponse } from "next/server";
import { demoSkillState, updateMastery } from "@/lib/learning/bkt";
import { evaluateSignalTransfer, signalTransferEvidenceSchema } from "@/lib/learning/evidence";
import { findOwnedSession, getDatabase, parentActor } from "@/lib/server/database";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const parsed = signalTransferEvidenceSchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: "Invalid evidence" }, { status: 400 });
  const { id: sessionId } = await context.params;
  const database = await getDatabase();
  const { correct, quality } = evaluateSignalTransfer(parsed.data);
  if (!database) {
    return NextResponse.json({ correct, quality, persistence: "ephemeral" });
  }
  const parentId = parentActor(request);
  if (!parentId) return NextResponse.json({ error: "Parent session required" }, { status: 401 });
  const session = await findOwnedSession(database, parentId, sessionId);
  if (!session) return NextResponse.json({ error: "Session not found" }, { status: 404 });
  if (session.current_phase !== "transfer") return NextResponse.json({ error: "Evidence is not expected in this quest phase" }, { status: 409 });

  if (!correct) return NextResponse.json({ correct, quality });
  if (session.audience_mode === "adult_demo") return NextResponse.json({ correct, quality, masteryUpdated: false, reason: "Adult demo sessions never update a learner record." });

  const existingEvidence = await database
    .prepare("SELECT id, quality FROM learner_evidence WHERE session_id = ? AND evidence_type = ? LIMIT 1")
    .bind(sessionId, parsed.data.type)
    .first<{ id: string; quality: string }>();
  if (existingEvidence) return NextResponse.json({ correct: true, quality: existingEvidence.quality, idempotent: true });

  const existing = await database
    .prepare("SELECT probability_mastery, uncertainty, evidence_count, last_observation, review_date, model_version, update_history_json FROM learner_skills WHERE parent_id = ? AND learner_id = ? AND skill_id = ?")
    .bind(parentId, session.learner_id, "systems.signal-pathway")
    .first<{ probability_mastery: number; uncertainty: number; evidence_count: number; last_observation: string | null; review_date: string; model_version: string; update_history_json: string }>();
  const prior = existing
    ? { ...demoSkillState, learnerId: session.learner_id, probabilityMastery: existing.probability_mastery, uncertainty: existing.uncertainty, evidenceCount: existing.evidence_count, lastObservation: existing.last_observation, reviewDate: existing.review_date, modelVersion: existing.model_version }
    : { ...demoSkillState, learnerId: session.learner_id };
  const now = new Date();
  const next = updateMastery(prior, quality, now);
  const history = existing ? JSON.parse(existing.update_history_json || "[]") : [];
  history.push({ at: now.toISOString(), evidenceType: parsed.data.type, quality, probabilityMastery: next.probabilityMastery });
  await database.batch([
    database.prepare("INSERT INTO learner_evidence (id, parent_id, learner_id, session_id, skill_id, evidence_type, quality, payload_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)").bind(crypto.randomUUID(), parentId, session.learner_id, sessionId, next.skillId, parsed.data.type, quality, JSON.stringify({ sender: parsed.data.sender, pathway: parsed.data.pathway, receiver: parsed.data.receiver, hintsUsed: parsed.data.hintsUsed }), now.toISOString()),
    database.prepare("INSERT INTO learner_skills (parent_id, learner_id, skill_id, probability_mastery, uncertainty, evidence_count, last_observation, review_date, model_version, update_history_json) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(parent_id, learner_id, skill_id) DO UPDATE SET probability_mastery = excluded.probability_mastery, uncertainty = excluded.uncertainty, evidence_count = excluded.evidence_count, last_observation = excluded.last_observation, review_date = excluded.review_date, model_version = excluded.model_version, update_history_json = excluded.update_history_json").bind(parentId, session.learner_id, next.skillId, next.probabilityMastery, next.uncertainty, next.evidenceCount, next.lastObservation, next.reviewDate, next.modelVersion, JSON.stringify(history)),
    database.prepare("UPDATE world_memories SET state_json = json_set(state_json, '$.currentBeatId', 'revision', '$.discoveries', json_insert(json_extract(state_json, '$.discoveries'), '$[#]', 'signals connect a sender, pathway, and receiver')), updated_at = ? WHERE parent_id = ? AND learner_id = ? AND quest_id = ?").bind(now.toISOString(), parentId, session.learner_id, session.quest_id),
  ]);
  return NextResponse.json({ correct: true, quality, mastery: { probabilityMastery: next.probabilityMastery, uncertainty: next.uncertainty, evidenceCount: next.evidenceCount } });
}
