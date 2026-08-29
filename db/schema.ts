import { integer, real, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const learners = sqliteTable("learners", {
  id: text("id").primaryKey(),
  parentId: text("parent_id").notNull(),
  displayName: text("display_name").notNull(),
  createdAt: text("created_at").notNull(),
});

export const sessions = sqliteTable("sessions", {
  id: text("id").primaryKey(),
  parentId: text("parent_id").notNull(),
  learnerId: text("learner_id").notNull(),
  questId: text("quest_id").notNull(),
  questVersion: text("quest_version").notNull(),
  status: text("status").notNull(),
  currentPhase: text("current_phase").notNull().default("hook"),
  currentStepId: text("current_step_id").notNull().default("hook"),
  revision: integer("revision").notNull().default(0),
  audienceMode: text("audience_mode").notNull().default("child_safe"),
  accessibilityJson: text("accessibility_json").notNull().default("{}"),
  createdAt: text("created_at").notNull(),
  expiresAt: text("expires_at").notNull(),
});

export const decisionTelemetry = sqliteTable("decision_telemetry", {
  id: text("id").primaryKey(),
  sessionId: text("session_id").notNull(),
  questVersion: text("quest_version").notNull(),
  stepId: text("step_id").notNull(),
  modelManifestId: text("model_manifest_id").notNull(),
  confidenceBucket: text("confidence_bucket").notNull(),
  hintLevel: integer("hint_level").notNull(),
  fallbackReason: text("fallback_reason"),
  providerClass: text("provider_class").notNull(),
  authorizedToolsJson: text("authorized_tools_json").notNull(),
  deniedToolsJson: text("denied_tools_json").notNull(),
  latencyBucket: text("latency_bucket").notNull(),
  createdAt: text("created_at").notNull(),
});

export const sessionEvents = sqliteTable("session_events", {
  id: text("id").primaryKey(),
  parentId: text("parent_id").notNull(),
  sessionId: text("session_id").notNull(),
  learnerId: text("learner_id").notNull(),
  questVersion: text("quest_version").notNull(),
  verb: text("verb").notNull(),
  object: text("object").notNull(),
  resultJson: text("result_json").notNull(),
  createdAt: text("created_at").notNull(),
  schemaVersion: integer("schema_version").notNull(),
});

export const learnerSkills = sqliteTable("learner_skills", {
  parentId: text("parent_id").notNull(),
  learnerId: text("learner_id").notNull(),
  skillId: text("skill_id").notNull(),
  probabilityMastery: real("probability_mastery").notNull(),
  uncertainty: real("uncertainty").notNull(),
  evidenceCount: integer("evidence_count").notNull(),
  lastObservation: text("last_observation"),
  reviewDate: text("review_date").notNull(),
  modelVersion: text("model_version").notNull(),
  updateHistoryJson: text("update_history_json").notNull(),
});

export const portfolioArtifacts = sqliteTable("portfolio_artifacts", {
  id: text("id").primaryKey(),
  parentId: text("parent_id").notNull(),
  learnerId: text("learner_id").notNull(),
  questVersion: text("quest_version").notNull(),
  objectKey: text("object_key").notNull(),
  title: text("title").notNull(),
  createdAt: text("created_at").notNull(),
});

export const learnerEvidence = sqliteTable("learner_evidence", {
  id: text("id").primaryKey(),
  parentId: text("parent_id").notNull(),
  learnerId: text("learner_id").notNull(),
  sessionId: text("session_id").notNull(),
  skillId: text("skill_id").notNull(),
  evidenceType: text("evidence_type").notNull(),
  quality: text("quality").notNull(),
  payloadJson: text("payload_json").notNull(),
  createdAt: text("created_at").notNull(),
});

export const worldMemories = sqliteTable("world_memories", {
  parentId: text("parent_id").notNull(),
  learnerId: text("learner_id").notNull(),
  questId: text("quest_id").notNull(),
  stateJson: text("state_json").notNull(),
  version: integer("version").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const candidateReleases = sqliteTable("candidate_releases", {
  id: text("id").primaryKey(),
  parentVersion: text("parent_version").notNull(),
  skillId: text("skill_id").notNull(),
  status: text("status").notNull(),
  mode: text("mode").notNull(),
  runloopDevboxId: text("runloop_devbox_id"),
  sourceManifestJson: text("source_manifest_json").notNull(),
  evaluationJson: text("evaluation_json").notNull(),
  reviewerId: text("reviewer_id"),
  createdAt: text("created_at").notNull(),
});
