CREATE TABLE IF NOT EXISTS learners (
  id TEXT PRIMARY KEY,
  parent_id TEXT NOT NULL,
  display_name TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  parent_id TEXT NOT NULL,
  learner_id TEXT NOT NULL,
  quest_id TEXT NOT NULL,
  quest_version TEXT NOT NULL,
  status TEXT NOT NULL,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS session_events (
  id TEXT PRIMARY KEY,
  parent_id TEXT NOT NULL,
  session_id TEXT NOT NULL,
  learner_id TEXT NOT NULL,
  quest_version TEXT NOT NULL,
  verb TEXT NOT NULL,
  object TEXT NOT NULL,
  result_json TEXT NOT NULL,
  created_at TEXT NOT NULL,
  schema_version INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS events_parent_session_idx ON session_events(parent_id, session_id);
CREATE TABLE IF NOT EXISTS learner_skills (
  parent_id TEXT NOT NULL,
  learner_id TEXT NOT NULL,
  skill_id TEXT NOT NULL,
  probability_mastery REAL NOT NULL,
  uncertainty REAL NOT NULL,
  evidence_count INTEGER NOT NULL,
  last_observation TEXT,
  review_date TEXT NOT NULL,
  model_version TEXT NOT NULL,
  update_history_json TEXT NOT NULL,
  PRIMARY KEY (parent_id, learner_id, skill_id)
);
CREATE TABLE IF NOT EXISTS portfolio_artifacts (
  id TEXT PRIMARY KEY,
  parent_id TEXT NOT NULL,
  learner_id TEXT NOT NULL,
  quest_version TEXT NOT NULL,
  object_key TEXT NOT NULL,
  title TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS candidate_releases (
  id TEXT PRIMARY KEY,
  parent_version TEXT NOT NULL,
  skill_id TEXT NOT NULL,
  status TEXT NOT NULL,
  mode TEXT NOT NULL,
  runloop_devbox_id TEXT,
  source_manifest_json TEXT NOT NULL,
  evaluation_json TEXT NOT NULL,
  reviewer_id TEXT,
  created_at TEXT NOT NULL
);
