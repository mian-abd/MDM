import { lostBrainSignalQuest } from "@/lib/content/lost-brain-signal";
import { tutorMoveSchema, type TutorMove } from "@/lib/content/types";
import type { QuestPhase } from "@/lib/learning/quest-machine";
import { readSecret } from "@/lib/server/bindings";
import { runloopTutorMove, type InferenceDecision } from "@/lib/server/inference";

const fallbackMoves: Record<QuestPhase, TutorMove> = {
  hook: { intent: "elicit", childFacingText: "Choose where Pulse began, then show the route you think the message should take.", toolCalls: [], safety: { allowed: true, reason: "Curated quest prompt" }, groundingReferences: ["lost-brain-signal@1.1.0"], evaluationReason: "Elicit an interest choice and pre-instruction model." },
  elicit: { intent: "probe", childFacingText: "Point to the beginning of your arrow and tell me what makes the signal start.", toolCalls: [{ tool: "ask_confirmation", arguments: { target: "arrow-origin" } }], safety: { allowed: true, reason: "Curated diagnostic probe" }, groundingReferences: ["lost-brain-signal@1.1.0"], evaluationReason: "Disambiguate direction before evaluation." },
  diagnose: { intent: "probe", childFacingText: "Does the sensory input send the first message, or does the brain?", toolCalls: [{ tool: "ask_confirmation", arguments: { choices: ["sensor", "brain"] } }], safety: { allowed: true, reason: "Curated confirmation" }, groundingReferences: ["lost-brain-signal@1.1.0"], evaluationReason: "Require a short confirmation." },
  scaffold: { intent: "hint", childFacingText: "Watch which part glows first, then compare it with the next region.", toolCalls: [{ tool: "offer_hint", arguments: { level: 1 } }], safety: { allowed: true, reason: "First rung of approved hint ladder" }, groundingReferences: ["lost-brain-signal@1.1.0"], evaluationReason: "Direct attention without giving the answer." },
  transfer: { intent: "probe", childFacingText: "Which rover part notices the rock before any other part responds?", toolCalls: [], safety: { allowed: true, reason: "Curated transfer probe" }, groundingReferences: ["lost-brain-signal@1.1.0"], evaluationReason: "Test the underlying relation in a novel context." },
  reflect: { intent: "reflect", childFacingText: "Complete this sentence: My model changed—or stayed the same—because I observed…", toolCalls: [], safety: { allowed: true, reason: "Curated reflection" }, groundingReferences: ["lost-brain-signal@1.1.0"], evaluationReason: "Make evidence-based revision explicit." },
  complete: { intent: "advance", childFacingText: "Pulse found the route. Your next review comes from the evidence you demonstrated—not from time spent.", toolCalls: [], safety: { allowed: true, reason: "Curated completion" }, groundingReferences: ["lost-brain-signal@1.1.0"], evaluationReason: "Close the session without overclaiming mastery." },
};

export function deterministicTutorMove(phase: QuestPhase) {
  return fallbackMoves[phase];
}

async function openAiTutorMove(phase: QuestPhase, observation: unknown, safetyIdentifier: string): Promise<TutorMove | null> {
  const apiKey = readSecret("OPENAI_API_KEY");
  const model = readSecret("OPENAI_ADULT_DEMO_MODEL") ?? "gpt-5.6-luna";
  if (!apiKey) return null;
  const step = lostBrainSignalQuest.steps.find((item) => item.phase === phase);
  if (!step) return null;

  const gatewayBase = (readSecret("OPENAI_GATEWAY_BASE_URL") ?? "https://api.openai.com/v1").replace(/\/$/, "");
  const response = await fetch(`${gatewayBase}/responses`, {
    method: "POST",
    headers: { authorization: `Bearer ${apiKey}`, "content-type": "application/json" },
    body: JSON.stringify({
      model,
      store: false,
      safety_identifier: safetyIdentifier,
      input: [
        {
          role: "system",
          content: [
            {
              type: "input_text",
              text: `You are a constrained AI guide for children ages 8–11. Choose exactly one pedagogical move. Ask for confirmation when evidence is ambiguous. Never infer emotion, personality, demographics, or learning style. Never give medical advice. Allowed tools: ${step.allowedTools.join(", ")}. Ground all claims in lost-brain-signal@1.1.0.`,
            },
          ],
        },
        { role: "user", content: [{ type: "input_text", text: JSON.stringify({ phase, observation }) }] },
      ],
      text: {
        format: {
          type: "json_schema",
          name: "tutor_move",
          strict: true,
          schema: {
            type: "object",
            additionalProperties: false,
            required: ["intent", "childFacingText", "toolCalls", "safety", "groundingReferences", "evaluationReason"],
            properties: {
              intent: { type: "string", enum: ["elicit", "probe", "hint", "model", "explain", "reflect", "advance"] },
              childFacingText: { type: "string" },
              toolCalls: { type: "array", items: { type: "object", additionalProperties: false, required: ["tool", "arguments"], properties: { tool: { type: "string", enum: step.allowedTools }, arguments: { type: "object" } } } },
              safety: { type: "object", additionalProperties: false, required: ["allowed", "reason"], properties: { allowed: { type: "boolean" }, reason: { type: "string" } } },
              groundingReferences: { type: "array", items: { type: "string" } },
              evaluationReason: { type: "string" },
            },
          },
        },
      },
    }),
  });
  if (!response.ok) return null;
  const payload = (await response.json()) as { output_text?: string; output?: Array<{ content?: Array<{ text?: string }> }> };
  const raw = payload.output_text ?? payload.output?.flatMap((item) => item.content ?? []).map((item) => item.text ?? "").join("");
  if (!raw) return null;
  const parsed = tutorMoveSchema.safeParse(JSON.parse(raw));
  return parsed.success ? parsed.data : null;
}

export async function providerTutorDecision(
  phase: QuestPhase,
  observation: unknown,
  policy: { audienceMode: "child_safe" | "adult_demo"; safetyIdentifier: string },
): Promise<InferenceDecision> {
  const runloop = await runloopTutorMove(phase, observation);
  if (runloop.move) return runloop;
  if (policy.audienceMode === "child_safe" || readSecret("OPENAI_FALLBACK_ENABLED") === "0") return runloop;
  const started = Date.now();
  const hosted = await openAiTutorMove(phase, observation, policy.safetyIdentifier).catch(() => null);
  return {
    mode: hosted ? "hosted" : "deterministic",
    move: hosted,
    latencyMs: Date.now() - started,
    fallbackReason: hosted ? runloop.fallbackReason : "all-providers-unavailable",
  };
}

export async function providerTutorMove(phase: QuestPhase, observation: unknown): Promise<TutorMove | null> {
  return (await providerTutorDecision(phase, observation, { audienceMode: "child_safe", safetyIdentifier: "legacy-child-safe" })).move;
}
