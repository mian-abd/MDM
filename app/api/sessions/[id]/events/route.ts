import { NextResponse } from "next/server";
import { NEXT_BEATS, PHASE_TRANSITIONS, validateQuestEvent } from "@/lib/learning/session-events";
import { findOwnedSession, getDatabase, parentActor } from "@/lib/server/database";
import { redactSensitiveText } from "@/lib/safety/policy";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const parsed = validateQuestEvent(await request.json());
  if (!parsed.success) return NextResponse.json({ error: "Invalid event" }, { status: 400 });
  const { id: sessionId } = await context.params;
  const database = await getDatabase();
  if (!database) return NextResponse.json({ accepted: true, persistence: "ephemeral" }, { status: 202 });
  const parentId = parentActor(request);
  if (!parentId) return NextResponse.json({ error: "Parent session required" }, { status: 401 });
  const session = await findOwnedSession(database, parentId, sessionId);
  if (!session) return NextResponse.json({ error: "Session not found" }, { status: 404 });
  const redactedResult = redactSensitiveText(JSON.stringify(parsed.data.result)).slice(0, 8000);
  const now = new Date();
  const statements = [
    database
      .prepare("INSERT INTO session_events (id, parent_id, session_id, learner_id, quest_version, verb, object, result_json, created_at, schema_version) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)")
      .bind(crypto.randomUUID(), parentId, sessionId, session.learner_id, parsed.data.questVersion, parsed.data.verb, parsed.data.object, redactedResult, now.toISOString(), 1),
  ];

  const transition = PHASE_TRANSITIONS[session.current_phase];
  if (transition && transition.verb === parsed.data.verb && transition.object === parsed.data.object) {
    statements.push(
      database.prepare("UPDATE sessions SET current_phase = ?, status = ? WHERE id = ? AND parent_id = ?").bind(
        transition.next,
        transition.next === "complete" ? "complete" : "active",
        sessionId,
        parentId,
      ),
    );
    statements.push(
      database.prepare("UPDATE world_memories SET state_json = json_set(state_json, '$.currentBeatId', ?), updated_at = ? WHERE parent_id = ? AND learner_id = ? AND quest_id = ?")
        .bind(NEXT_BEATS[transition.next] ?? transition.next, now.toISOString(), parentId, session.learner_id, session.quest_id),
    );
  }
  if (parsed.data.verb === "selected" && parsed.data.object === "interest-path") {
    statements.push(
      database.prepare("UPDATE world_memories SET state_json = json_set(state_json, '$.interestPath', ?), updated_at = ? WHERE parent_id = ? AND learner_id = ? AND quest_id = ?")
        .bind(parsed.data.result.interestPath, now.toISOString(), parentId, session.learner_id, session.quest_id),
    );
  }
  await database.batch(statements);
  return NextResponse.json({ accepted: true }, { status: 202 });
}
