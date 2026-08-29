import { NextResponse } from "next/server";
import { z } from "zod";
import { lostBrainSignalQuest } from "@/lib/content/lost-brain-signal";
import { moderateChildText, validateTutorMove } from "@/lib/safety/policy";
import { findOwnedSession, getDatabase, parentActor } from "@/lib/server/database";
import { runloopModerate } from "@/lib/server/inference";
import { deterministicTutorMove, providerTutorDecision } from "@/lib/server/tutor";
import { nextQuestPhase, type QuestAction } from "@/lib/learning/session-runtime";

const phaseSchema = z.enum(["hook", "elicit", "diagnose", "scaffold", "transfer", "reflect", "complete"]);
const actionSchema = z.object({
  type: z.enum(["begin", "submit_model", "confirm_direction", "complete_test", "submit_transfer", "complete_reflection"]),
  value: z.string().max(500).optional(),
}).optional();
const turnSchema = z.object({
  clientRevision: z.number().int().nonnegative(),
  transcript: z.string().max(4000).optional(),
  asrConfidence: z.number().min(0).max(1).optional(),
  canvas: z.object({ objectCount: z.number().int().nonnegative(), labels: z.array(z.string().max(80)).max(40), relationships: z.array(z.string().max(80)).max(80), rasterDataUrl: z.string().max(3_000_000).optional() }).optional(),
  sceneActions: z.array(z.string().max(80)).max(100).default([]),
  selectedEvidence: z.array(z.string().max(120)).max(20).default([]),
  accessibilityModality: z.enum(["voice", "text", "choice", "drawing", "model"]).default("choice"),
  action: actionSchema,
});

function latencyBucket(milliseconds: number) {
  if (milliseconds < 1_000) return "under-1s";
  if (milliseconds < 4_000) return "1-4s";
  if (milliseconds < 8_000) return "4-8s";
  return "over-8s";
}

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const parsed = turnSchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: "Invalid multimodal turn" }, { status: 400 });
  const { id: sessionId } = await context.params;
  const database = await getDatabase();
  const parentId = parentActor(request);
  if (!database || !parentId) {
    return NextResponse.json({ error: "Authoritative session storage unavailable", fallback: "deterministic-client" }, { status: 503 });
  }
  const session = await findOwnedSession(database, parentId, sessionId);
  if (!session) return NextResponse.json({ error: "Session not found" }, { status: 404 });
  if (session.revision !== parsed.data.clientRevision) {
    return NextResponse.json({ error: "Stale session revision", serverRevision: session.revision, currentStepId: session.current_step_id, currentPhase: session.current_phase }, { status: 409 });
  }

  const deterministicModeration = moderateChildText(parsed.data.transcript ?? "");
  const inputGuard = await runloopModerate(parsed.data.transcript ?? "");
  if (!deterministicModeration.allowed || inputGuard?.allowed === false) {
    return NextResponse.json({
      sessionId,
      serverRevision: session.revision,
      currentStepId: session.current_step_id,
      providerClass: "deterministic",
      move: { intent: "probe", childFacingText: deterministicModeration.response || "Let’s pause and ask a trusted adult who is with you.", toolCalls: [], safety: { allowed: false, reason: "Trusted-adult escalation" }, groundingReferences: [], evaluationReason: "Safety policy intervention" },
    });
  }

  let phase = phaseSchema.parse(session.current_phase);
  let revision = session.revision;
  let transitioned = false;
  const nextPhase = nextQuestPhase(phase, parsed.data.action?.type as QuestAction | undefined, {
    hasInitialModel: Boolean((parsed.data.canvas?.objectCount ?? 0) > 0 || parsed.data.transcript?.trim()),
    transferPathway: parsed.data.action?.value,
    reflection: parsed.data.action?.value,
  });
  if (nextPhase) {
    const nextRevision = revision + 1;
    const update = await database.prepare("UPDATE sessions SET current_phase = ?, current_step_id = ?, revision = ?, status = ? WHERE id = ? AND parent_id = ? AND revision = ?")
      .bind(nextPhase, nextPhase, nextRevision, nextPhase === "complete" ? "complete" : "active", sessionId, parentId, revision)
      .run();
    if ((update.meta?.changes ?? 0) !== 1) {
      const authoritative = await findOwnedSession(database, parentId, sessionId);
      return NextResponse.json({ error: "Stale session revision", serverRevision: authoritative?.revision, currentStepId: authoritative?.current_step_id, currentPhase: authoritative?.current_phase }, { status: 409 });
    }
    phase = nextPhase;
    revision = nextRevision;
    transitioned = true;
  }

  const hasDirection = (parsed.data.canvas?.relationships.length ?? 0) > 0;
  const observation = {
    transcript: parsed.data.transcript,
    canvas: parsed.data.canvas ?? { objectCount: 0, labels: [], relationships: [] },
    sceneActions: parsed.data.sceneActions,
    hypotheses: [
      { interpretation: "The route begins at the sensory input and moves toward processing regions.", confidence: hasDirection ? 0.68 : 0.44, evidence: [`${parsed.data.canvas?.objectCount ?? 0} visible objects`] },
      { interpretation: "The route direction is reversed or not yet visible.", confidence: hasDirection ? 0.32 : 0.41, evidence: ["Direction requires confirmation"] },
    ],
    missingEvidence: hasDirection ? [] : ["direction of the first connection"],
    requiredConfirmation: !hasDirection || (parsed.data.asrConfidence !== undefined && parsed.data.asrConfidence < 0.6),
  };
  const decision = await providerTutorDecision(phase, observation, { audienceMode: session.audience_mode, safetyIdentifier: `atelier-${sessionId}` })
    .catch(() => ({ mode: "deterministic" as const, move: null, latencyMs: 0, fallbackReason: "orchestrator-error" }));
  const proposedMove = decision.move ?? deterministicTutorMove(phase);
  const step = lostBrainSignalQuest.steps.find((item) => item.phase === phase) ?? lostBrainSignalQuest.steps[0];
  const validation = validateTutorMove(proposedMove, step.allowedTools);
  const outputGuard = await runloopModerate(proposedMove.childFacingText);
  const safeMove = validation.valid && outputGuard?.allowed !== false ? proposedMove : deterministicTutorMove(phase);
  const providerClass = decision.move && validation.valid ? (decision.mode === "hosted" ? "cloud-adult-demo" : "open") : "deterministic";
  const authorizedTools = safeMove.toolCalls.map((call) => call.tool);
  await database.prepare("INSERT INTO decision_telemetry (id, session_id, quest_version, step_id, model_manifest_id, confidence_bucket, hint_level, fallback_reason, provider_class, authorized_tools_json, denied_tools_json, latency_bucket, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)")
    .bind(crypto.randomUUID(), sessionId, session.quest_version, phase, providerClass === "open" ? "qwen3-4b-instruct-2507" : providerClass, observation.requiredConfirmation ? "uncertain" : "medium", safeMove.intent === "hint" ? 1 : 0, decision.fallbackReason ?? null, providerClass, JSON.stringify(authorizedTools), JSON.stringify(validation.invalidTools), latencyBucket(decision.latencyMs), new Date().toISOString())
    .run();

  return NextResponse.json({
    sessionId,
    move: safeMove,
    serverRevision: revision,
    currentStepId: phase,
    deterministicTransition: transitioned ? { from: session.current_phase, to: phase } : null,
    acceptedEvidence: { modality: parsed.data.accessibilityModality, selected: parsed.data.selectedEvidence, requiresConfirmation: observation.requiredConfirmation },
    approvedSceneCommands: safeMove.toolCalls,
    providerClass,
    latencyMs: decision.latencyMs,
    fallbackReason: decision.fallbackReason,
  });
}
