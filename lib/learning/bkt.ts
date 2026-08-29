import type { LearnerSkillState } from "@/lib/content/types";

export type EvidenceQuality = "strong" | "partial" | "insufficient";

const clamp = (value: number) => Math.max(0.001, Math.min(0.999, value));

export function applyForgetting(state: LearnerSkillState, daysElapsed: number): LearnerSkillState {
  const elapsed = Math.max(0, daysElapsed);
  const retained = state.probabilityMastery * Math.pow(1 - state.forgetting, elapsed);
  return {
    ...state,
    probabilityMastery: clamp(retained),
    uncertainty: Math.min(1, state.uncertainty + Math.min(elapsed * 0.015, 0.3)),
  };
}

export function updateMastery(
  state: LearnerSkillState,
  quality: EvidenceQuality,
  observedAt = new Date()
): LearnerSkillState {
  if (quality === "insufficient") return state;

  const prior = clamp(state.probabilityMastery);
  const correct = quality === "strong";
  const likelihoodMastered = correct ? 1 - state.slip : state.slip;
  const likelihoodUnmastered = correct ? state.guess : 1 - state.guess;
  const posterior =
    (prior * likelihoodMastered) /
    (prior * likelihoodMastered + (1 - prior) * likelihoodUnmastered);
  const afterLearning = posterior + (1 - posterior) * state.learning;
  const reviewDays = afterLearning >= 0.85 ? 7 : afterLearning >= 0.65 ? 3 : 1;

  return {
    ...state,
    probabilityMastery: clamp(afterLearning),
    uncertainty: Math.max(0.05, state.uncertainty * (quality === "strong" ? 0.7 : 0.9)),
    evidenceCount: state.evidenceCount + 1,
    lastObservation: observedAt.toISOString(),
    reviewDate: new Date(observedAt.getTime() + reviewDays * 86_400_000).toISOString(),
  };
}

export const demoSkillState: LearnerSkillState = {
  learnerId: "demo-nova",
  skillId: "systems.signal-pathway",
  probabilityMastery: 0.35,
  uncertainty: 0.5,
  evidenceCount: 0,
  lastObservation: null,
  reviewDate: new Date().toISOString(),
  modelVersion: "bkt-atelier-1",
  slip: 0.1,
  guess: 0.2,
  learning: 0.18,
  forgetting: 0.015,
};
