import { z } from "zod";
import { LOST_BRAIN_SIGNAL_VERSION } from "@/lib/content/lost-brain-signal";

export const sessionEventSchema = z.object({
  verb: z.string().min(1).max(60),
  object: z.string().min(1).max(120),
  result: z.record(z.string(), z.unknown()).default({}),
  questVersion: z.literal(LOST_BRAIN_SIGNAL_VERSION),
});

const emptyResult = z.object({}).strict();
const resultSchemas: Record<string, z.ZodType<Record<string, unknown>>> = {
  "started:quest": emptyResult,
  "selected:interest-path": z.object({ interestPath: z.enum(["eye", "skin", "memory"]) }).strict(),
  "submitted:initial-model": z.object({ canvasObjects: z.number().int().min(0).max(10_000), hasExplanation: z.boolean() }).strict(),
  "confirmed:signal-direction": z.object({ choice: z.enum(["sensor", "brain"]) }).strict(),
  "requested:hint": z.object({ level: z.number().int().min(1).max(5), kind: z.enum(["attention", "recall", "partial", "worked-example", "explanation"]) }).strict(),
  "completed:model-test": z.object({ regions: z.array(z.enum(["sensory", "pathway", "control"])).max(3) }).strict(),
  "attempted:rover-mapping": z.object({ complete: z.boolean(), correct: z.literal(false) }).strict(),
  "completed:quest": z.object({ mastery: z.number().min(0).max(1) }).strict(),
};

export function validateQuestEvent(input: unknown) {
  const envelope = sessionEventSchema.safeParse(input);
  if (!envelope.success) return { success: false as const, error: envelope.error };
  if (envelope.data.verb === "validated" || envelope.data.object === "transfer-evidence") return { success: false as const, error: new Error("Server-only evidence") };
  const allowedInteraction = envelope.data.verb === "interacted" && (
    /^model-region:(sensory|pathway|control)$/.test(envelope.data.object)
    || /^organ:(brain|skin|heart|lungs|kidneys|intestine|eye|liver|pancreas)$/.test(envelope.data.object)
  );
  const resultSchema = allowedInteraction
    ? emptyResult
    : resultSchemas[`${envelope.data.verb}:${envelope.data.object}`];
  const result = resultSchema?.safeParse(envelope.data.result);
  if (!result?.success) return { success: false as const, error: result?.error ?? new Error("Unknown event") };
  return { success: true as const, data: { ...envelope.data, result: result.data } };
}

export const PHASE_TRANSITIONS: Record<string, { verb: string; object: string; next: string }> = {
  hook: { verb: "started", object: "quest", next: "elicit" },
  elicit: { verb: "submitted", object: "initial-model", next: "diagnose" },
  diagnose: { verb: "confirmed", object: "signal-direction", next: "scaffold" },
  scaffold: { verb: "completed", object: "model-test", next: "transfer" },
  reflect: { verb: "completed", object: "quest", next: "complete" },
};

export const NEXT_BEATS: Record<string, string> = { elicit: "first-model", diagnose: "two-meanings", scaffold: "region-trial", transfer: "new-world", complete: "light-returns" };
