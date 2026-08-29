ALTER TABLE sessions ADD COLUMN current_phase TEXT NOT NULL DEFAULT 'hook';

CREATE TABLE IF NOT EXISTS learner_evidence (
  id TEXT PRIMARY KEY,
  parent_id TEXT NOT NULL,
  learner_id TEXT NOT NULL,
  session_id TEXT NOT NULL,
  skill_id TEXT NOT NULL,
  evidence_type TEXT NOT NULL,
  quality TEXT NOT NULL,
  payload_json TEXT NOT NULL,
  created_at TEXT NOT NULL,
  UNIQUE(session_id, evidence_type)
);

CREATE INDEX IF NOT EXISTS evidence_parent_learner_idx
ON learner_evidence(parent_id, learner_id);

CREATE TABLE IF NOT EXISTS world_memories (
  parent_id TEXT NOT NULL,
  learner_id TEXT NOT NULL,
  quest_id TEXT NOT NULL,
  state_json TEXT NOT NULL,
  version INTEGER NOT NULL,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (parent_id, learner_id, quest_id)
);
