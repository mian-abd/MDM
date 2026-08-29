import type { QuestPhase } from "@/lib/learning/quest-machine";

export type AudienceMode = "child_safe" | "adult_demo";
export type QuestAction = "begin" | "submit_model" | "confirm_direction" | "complete_test" | "submit_transfer" | "complete_reflection";

const TRANSITIONS: Record<QuestPhase, { action: QuestAction; next: QuestPhase } | undefined> = {
  hook: { action: "begin", next: "elicit" },
  elicit: { action: "submit_model", next: "diagnose" },
  diagnose: { action: "confirm_direction", next: "scaffold" },
  scaffold: { action: "complete_test", next: "transfer" },
  transfer: { action: "submit_transfer", next: "reflect" },
  reflect: { action: "complete_reflection", next: "complete" },
  complete: undefined,
};

export function providerPolicyForAudience(audienceMode: AudienceMode) {
  return audienceMode === "child_safe"
    ? { openModelsOnly: true, cloudFallback: false, updatesLearnerRecord: true }
    : { openModelsOnly: false, cloudFallback: true, updatesLearnerRecord: false };
}

export function nextQuestPhase(phase: QuestPhase, action: QuestAction | undefined, evidence: { hasInitialModel?: boolean; transferPathway?: string; reflection?: string }) {
  const transition = TRANSITIONS[phase];
  if (!transition || transition.action !== action) return null;
  if (phase === "elicit" && !evidence.hasInitialModel) return null;
  if (phase === "transfer" && evidence.transferPathway?.toLowerCase() !== "wire") return null;
  if (phase === "reflect" && !evidence.reflection?.trim()) return null;
  return transition.next;
}
