import { NextResponse } from "next/server";
import { z } from "zod";
import { lostBrainSignalQuest } from "@/lib/content/lost-brain-signal";
import type { QuestPhase } from "@/lib/learning/quest-machine";
import { moderateChildText, validateTutorMove } from "@/lib/safety/policy";
import { findOwnedSession, getDatabase, parentActor } from "@/lib/server/database";
import { deterministicTutorMove, providerTutorDecision } from "@/lib/server/tutor";

const turnSchema = z.object({
  phase: z.enum(["hook", "elicit", "diagnose", "scaffold", "transfer", "reflect", "complete"]),
  transcript: z.string().max(4000).optional(),
  canvas: z.object({ objectCount: z.number().int().nonnegative(), labels: z.array(z.string().max(80)).max(40), relationships: z.array(z.string().max(80)).max(80), rasterDataUrl: z.string().max(3_000_000).optional() }).optional(),
  sceneActions: z.array(z.string().max(80)).max(100).default([]),
});

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const parsed = turnSchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: "Invalid multimodal turn" }, { status: 400 });
  const { id: sessionId } = await context.params;
  const database = await getDatabase();
  if (database) {
    const parentId = parentActor(request);
    if (!parentId) return NextResponse.json({ error: "Parent session required" }, { status: 401 });
    const session = await findOwnedSession(database, parentId, sessionId);
    if (!session) return NextResponse.json({ error: "Session not found" }, { status: 404 });
    if (session.current_phase !== parsed.data.phase) {
      return NextResponse.json({ error: "Stale quest phase", expectedPhase: session.current_phase }, { status: 409 });
    }
  }
  const moderation = moderateChildText(parsed.data.transcript ?? "");
  if (!moderation.allowed) {
    return NextResponse.json({
      sessionId,
      mode: "safety-fallback",
      move: { intent: "probe", childFacingText: moderation.response, toolCalls: [], safety: { allowed: false, reason: "Escalate to trusted adult" }, groundingReferences: [], evaluationReason: "Safety policy intervention" },
    });
  }
  const phase = parsed.data.phase as QuestPhase;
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
    requiredConfirmation: !hasDirection,
  };
  const decision = await providerTutorDecision(phase, observation).catch(() => ({ mode: "deterministic" as const, move: null, latencyMs: 0, fallbackReason: "orchestrator-error" }));
  const move = decision.move ?? deterministicTutorMove(phase);
  const step = lostBrainSignalQuest.steps.find((item) => item.phase === phase) ?? lostBrainSignalQuest.steps[0];
  const validation = validateTutorMove(move, step.allowedTools);
  const safeMove = validation.valid ? move : deterministicTutorMove(phase);
  return NextResponse.json({ sessionId, mode: decision.move && validation.valid ? decision.mode : "deterministic", latencyMs: decision.latencyMs, fallbackReason: decision.fallbackReason, move: safeMove });
}
