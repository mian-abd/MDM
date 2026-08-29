import { bindings } from "@/lib/server/bindings";

const SCHEMA = [
  "CREATE TABLE IF NOT EXISTS learners (id TEXT PRIMARY KEY, parent_id TEXT NOT NULL, display_name TEXT NOT NULL, created_at TEXT NOT NULL)",
  "CREATE TABLE IF NOT EXISTS sessions (id TEXT PRIMARY KEY, parent_id TEXT NOT NULL, learner_id TEXT NOT NULL, quest_id TEXT NOT NULL, quest_version TEXT NOT NULL, status TEXT NOT NULL, current_phase TEXT NOT NULL DEFAULT 'hook', current_step_id TEXT NOT NULL DEFAULT 'hook', revision INTEGER NOT NULL DEFAULT 0, audience_mode TEXT NOT NULL DEFAULT 'child_safe', accessibility_json TEXT NOT NULL DEFAULT '{}', created_at TEXT NOT NULL, expires_at TEXT NOT NULL)",
  "CREATE TABLE IF NOT EXISTS session_events (id TEXT PRIMARY KEY, parent_id TEXT NOT NULL, session_id TEXT NOT NULL, learner_id TEXT NOT NULL, quest_version TEXT NOT NULL, verb TEXT NOT NULL, object TEXT NOT NULL, result_json TEXT NOT NULL, created_at TEXT NOT NULL, schema_version INTEGER NOT NULL)",
  "CREATE INDEX IF NOT EXISTS events_parent_session_idx ON session_events(parent_id, session_id)",
  "CREATE TABLE IF NOT EXISTS learner_skills (parent_id TEXT NOT NULL, learner_id TEXT NOT NULL, skill_id TEXT NOT NULL, probability_mastery REAL NOT NULL, uncertainty REAL NOT NULL, evidence_count INTEGER NOT NULL, last_observation TEXT, review_date TEXT NOT NULL, model_version TEXT NOT NULL, update_history_json TEXT NOT NULL, PRIMARY KEY (parent_id, learner_id, skill_id))",
  "CREATE TABLE IF NOT EXISTS portfolio_artifacts (id TEXT PRIMARY KEY, parent_id TEXT NOT NULL, learner_id TEXT NOT NULL, quest_version TEXT NOT NULL, object_key TEXT NOT NULL, title TEXT NOT NULL, created_at TEXT NOT NULL)",
  "CREATE TABLE IF NOT EXISTS learner_evidence (id TEXT PRIMARY KEY, parent_id TEXT NOT NULL, learner_id TEXT NOT NULL, session_id TEXT NOT NULL, skill_id TEXT NOT NULL, evidence_type TEXT NOT NULL, quality TEXT NOT NULL, payload_json TEXT NOT NULL, created_at TEXT NOT NULL, UNIQUE(session_id, evidence_type))",
  "CREATE INDEX IF NOT EXISTS evidence_parent_learner_idx ON learner_evidence(parent_id, learner_id)",
  "CREATE TABLE IF NOT EXISTS world_memories (parent_id TEXT NOT NULL, learner_id TEXT NOT NULL, quest_id TEXT NOT NULL, state_json TEXT NOT NULL, version INTEGER NOT NULL, updated_at TEXT NOT NULL, PRIMARY KEY (parent_id, learner_id, quest_id))",
  "CREATE TABLE IF NOT EXISTS candidate_releases (id TEXT PRIMARY KEY, parent_version TEXT NOT NULL, skill_id TEXT NOT NULL, status TEXT NOT NULL, mode TEXT NOT NULL, runloop_devbox_id TEXT, source_manifest_json TEXT NOT NULL, evaluation_json TEXT NOT NULL, reviewer_id TEXT, created_at TEXT NOT NULL)",
  "CREATE TABLE IF NOT EXISTS decision_telemetry (id TEXT PRIMARY KEY, session_id TEXT NOT NULL, quest_version TEXT NOT NULL, step_id TEXT NOT NULL, model_manifest_id TEXT NOT NULL, confidence_bucket TEXT NOT NULL, hint_level INTEGER NOT NULL, fallback_reason TEXT, provider_class TEXT NOT NULL, authorized_tools_json TEXT NOT NULL, denied_tools_json TEXT NOT NULL, latency_bucket TEXT NOT NULL, created_at TEXT NOT NULL)",
];

const SESSION_COLUMNS = [
  ["current_step_id", "TEXT NOT NULL DEFAULT 'hook'"],
  ["revision", "INTEGER NOT NULL DEFAULT 0"],
  ["audience_mode", "TEXT NOT NULL DEFAULT 'child_safe'"],
  ["accessibility_json", "TEXT NOT NULL DEFAULT '{}'"],
] as const;

let initialized = false;

export async function getDatabase() {
  const database = bindings().DB;
  if (!database) return null;
  if (!initialized) {
    await database.batch(SCHEMA.map((statement) => database.prepare(statement)));
    const columns = await database.prepare("PRAGMA table_info(sessions)").all<{ name: string }>();
    const existing = new Set((columns.results ?? []).map((column) => column.name));
    for (const [name, definition] of SESSION_COLUMNS) {
      if (!existing.has(name)) await database.prepare(`ALTER TABLE sessions ADD COLUMN ${name} ${definition}`).run();
    }
    initialized = true;
  }
  return database;
}

export function parentActor(request: Request) {
  const platformId = request.headers.get("oai-authenticated-user-id");
  if (platformId) return `oai:${platformId}`;
  const cookie = request.headers.get("cookie") ?? "";
  const match = cookie.match(/(?:^|;\s*)atelier_parent=([^;]+)/);
  return match ? decodeURIComponent(match[1]) : null;
}

export function createDeviceParentId() {
  return `device:${crypto.randomUUID()}`;
}

export function ownedLearnerId(parentId: string, profileId: string) {
  const safeProfile = profileId.replace(/[^a-zA-Z0-9_-]/g, "-").slice(0, 40) || "primary";
  return `${parentId}:${safeProfile}`;
}

export async function findOwnedSession(database: D1Database, parentId: string, sessionId: string) {
  return database
    .prepare("SELECT id, learner_id, quest_id, quest_version, current_phase, current_step_id, revision, audience_mode FROM sessions WHERE id = ? AND parent_id = ? LIMIT 1")
    .bind(sessionId, parentId)
    .first<{ id: string; learner_id: string; quest_id: string; quest_version: string; current_phase: string; current_step_id: string; revision: number; audience_mode: "child_safe" | "adult_demo" }>();
}
