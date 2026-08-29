import { NextResponse } from "next/server";
import { z } from "zod";
import { LOST_BRAIN_SIGNAL_VERSION } from "@/lib/content/lost-brain-signal";
import { createDeviceParentId, getDatabase, ownedLearnerId, parentActor } from "@/lib/server/database";
import { providerPolicyForAudience } from "@/lib/learning/session-runtime";

const requestSchema = z.object({
  learnerId: z.string().min(1).max(80),
  questId: z.literal("lost-brain-signal"),
  questVersion: z.literal(LOST_BRAIN_SIGNAL_VERSION),
  displayName: z.string().min(1).max(40).optional(),
  interestPath: z.enum(["eye", "skin", "memory"]).nullable().optional(),
  audienceMode: z.enum(["child_safe", "adult_demo"]).default("child_safe"),
  accessibilityPreferences: z.object({
    captions: z.boolean().default(true),
    reducedMotion: z.boolean().default(false),
    preferredInput: z.enum(["voice", "text", "choice"]).default("choice"),
  }).default({ captions: true, reducedMotion: false, preferredInput: "choice" }),
});

export async function POST(request: Request) {
  const parsed = requestSchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: "Invalid session request" }, { status: 400 });
  const id = crypto.randomUUID();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  const existingParentId = parentActor(request);
  const parentId = existingParentId ?? createDeviceParentId();
  const learnerId = ownedLearnerId(parentId, parsed.data.learnerId);
  const database = await getDatabase();
  if (database) {
    await database.batch([
      database.prepare("INSERT OR IGNORE INTO learners (id, parent_id, display_name, created_at) VALUES (?, ?, ?, ?)").bind(learnerId, parentId, parsed.data.displayName ?? "Explorer", now.toISOString()),
      database.prepare("INSERT INTO sessions (id, parent_id, learner_id, quest_id, quest_version, status, current_phase, current_step_id, revision, audience_mode, accessibility_json, created_at, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)").bind(id, parentId, learnerId, parsed.data.questId, parsed.data.questVersion, "active", "hook", "hook", 0, parsed.data.audienceMode, JSON.stringify(parsed.data.accessibilityPreferences), now.toISOString(), expiresAt.toISOString()),
      database.prepare("INSERT INTO world_memories (parent_id, learner_id, quest_id, state_json, version, updated_at) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(parent_id, learner_id, quest_id) DO UPDATE SET state_json = excluded.state_json, version = excluded.version, updated_at = excluded.updated_at").bind(parentId, learnerId, parsed.data.questId, JSON.stringify({ interestPath: parsed.data.interestPath ?? null, discoveries: [], unresolvedMysteries: ["lost-brain-signal"], attemptedRepresentations: [], currentBeatId: "doorway" }), 1, now.toISOString()),
    ]);
  }
  const response = NextResponse.json({
    id,
    sessionId: id,
    learnerId,
    questVersion: parsed.data.questVersion,
    serverRevision: 0,
    currentStepId: "hook",
    publishedQuest: { id: parsed.data.questId, version: parsed.data.questVersion, title: "Lost Brain Signal" },
    providerPolicy: providerPolicyForAudience(parsed.data.audienceMode),
    retentionPolicy: { rawAudio: "transient", canvasRaster: "session-only", transcript: "under-24-hours" },
    featureFlags: { brainPrimerBridge: true, oxygenRelayPreview: true, fuelJourneyPreview: true },
    persistence: database ? "d1" : "ephemeral",
  }, { status: 201 });
  if (!existingParentId) {
    response.headers.append("set-cookie", `atelier_parent=${encodeURIComponent(parentId)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=31536000`);
  }
  return response;
}
