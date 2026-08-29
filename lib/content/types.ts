import { z } from "zod";

export const questToolSchema = z.enum([
  "highlight_structure",
  "set_scene_state",
  "compare_models",
  "request_canvas_focus",
  "place_evidence_card",
  "offer_hint",
  "ask_confirmation",
  "advance_quest_step",
  "record_validated_evidence",
]);

export const sourceRecordSchema = z.object({
  id: z.string(),
  title: z.string(),
  url: z.string().url(),
  author: z.string(),
  license: z.string(),
  permittedUses: z.array(z.string()),
  jurisdiction: z.string(),
  retrievedAt: z.string(),
  contentHash: z.string(),
  transformations: z.array(z.string()),
  reviewer: z.string(),
  attribution: z.string(),
});

export const hintSchema = z.object({
  level: z.number().int().min(1).max(5),
  kind: z.enum(["attention", "recall", "partial", "worked-example", "explanation"]),
  text: z.string(),
});

export const interestPathSchema = z.enum(["eye", "skin", "memory"]);

export const storyBeatSchema = z.object({
  id: z.string(),
  phase: z.enum(["hook", "elicit", "diagnose", "scaffold", "transfer", "reflect", "complete"]),
  title: z.string(),
  narration: z.string(),
  sceneState: z.string(),
  availableInterestPaths: z.array(interestPathSchema).default([]),
  consequence: z.string(),
});

export const storyWorldSchema = z.object({
  id: z.string(),
  title: z.string(),
  premise: z.string(),
  guideDisclosure: z.string(),
  storyObject: z.object({
    id: z.string(),
    name: z.string(),
    description: z.string(),
  }),
  interestChoices: z.array(
    z.object({
      id: interestPathSchema,
      title: z.string(),
      prompt: z.string(),
      organId: z.enum(["brain", "eyeball", "skin"]),
      callback: z.string(),
    }),
  ),
});

export const questStepSchema = z.object({
  id: z.string(),
  phase: z.enum(["hook", "elicit", "observe", "diagnose", "scaffold", "transfer", "reflect", "complete"]),
  objective: z.string(),
  prompt: z.string(),
  allowedTools: z.array(questToolSchema),
  expectedEvidence: z.array(z.string()),
  misconceptionHypotheses: z.array(z.string()),
  hintLadder: z.array(hintSchema),
  completionRule: z.string(),
  deterministicFallback: z.string(),
  rubric: z.object({
    correctness: z.string(),
    reasoning: z.string(),
    representation: z.string(),
    confidence: z.string(),
  }),
});

export const questPackSchema = z.object({
  id: z.string(),
  version: z.string(),
  locale: z.string(),
  ageRange: z.tuple([z.number(), z.number()]),
  durationMinutes: z.tuple([z.number(), z.number()]),
  status: z.enum(["draft", "review", "published", "archived"]),
  title: z.string(),
  subtitle: z.string(),
  learningObjectives: z.array(z.string()),
  prerequisiteSkillIds: z.array(z.string()),
  standards: z.array(z.string()),
  approvedVocabulary: z.array(z.string()),
  storyWorld: storyWorldSchema,
  storyBeats: z.array(storyBeatSchema),
  steps: z.array(questStepSchema),
  safetyConstraints: z.array(z.string()),
  accessibilityAlternatives: z.array(z.string()),
  sources: z.array(sourceRecordSchema),
  changelog: z.array(z.string()),
});

export type QuestTool = z.infer<typeof questToolSchema>;
export type InterestPath = z.infer<typeof interestPathSchema>;
export type StoryBeat = z.infer<typeof storyBeatSchema>;
export type StoryWorld = z.infer<typeof storyWorldSchema>;
export type QuestStep = z.infer<typeof questStepSchema>;
export type QuestPack = z.infer<typeof questPackSchema>;

export const tutorObservationSchema = z.object({
  transcript: z.string().max(4000).optional(),
  canvas: z.object({
    objectCount: z.number().int().nonnegative(),
    labels: z.array(z.string()),
    relationships: z.array(z.string()),
    rasterDataUrl: z.string().max(3_000_000).optional(),
  }),
  sceneActions: z.array(z.string()),
  hypotheses: z.array(
    z.object({
      interpretation: z.string(),
      confidence: z.number().min(0).max(1),
      evidence: z.array(z.string()),
    }),
  ),
  missingEvidence: z.array(z.string()),
  requiredConfirmation: z.boolean(),
});

export const tutorMoveSchema = z.object({
  intent: z.enum(["elicit", "probe", "hint", "model", "explain", "reflect", "advance"]),
  childFacingText: z.string().max(800),
  toolCalls: z.array(
    z.object({ tool: questToolSchema, arguments: z.record(z.string(), z.unknown()) })
  ),
  safety: z.object({ allowed: z.boolean(), reason: z.string() }),
  groundingReferences: z.array(z.string()),
  evaluationReason: z.string().max(500),
});

export type TutorObservation = z.infer<typeof tutorObservationSchema>;
export type TutorMove = z.infer<typeof tutorMoveSchema>;

export type LearnerSkillState = {
  learnerId: string;
  skillId: string;
  probabilityMastery: number;
  uncertainty: number;
  evidenceCount: number;
  lastObservation: string | null;
  reviewDate: string;
  modelVersion: string;
  slip: number;
  guess: number;
  learning: number;
  forgetting: number;
};

export const worldMemorySchema = z.object({
  learnerId: z.string(),
  questId: z.string(),
  interestPath: interestPathSchema.nullable(),
  discoveries: z.array(z.string()),
  unresolvedMysteries: z.array(z.string()),
  attemptedRepresentations: z.array(z.enum(["drawing", "speech", "text", "3d", "card-sort"])),
  currentBeatId: z.string(),
  updatedAt: z.string(),
  version: z.number().int().positive(),
});

export type WorldMemory = z.infer<typeof worldMemorySchema>;

export const modelRegistryEntrySchema = z.object({
  id: z.string(),
  manifestId: z.string(),
  role: z.enum(["tutor", "vision", "speech-recognition", "speech-synthesis", "safety", "forge-retrieval"]),
  runtime: z.string(),
  revision: z.string(),
  quantization: z.string().nullable(),
  license: z.string(),
  executionProfile: z.enum(["cpu-32gb", "gpu-32gb", "hosted-fallback"]),
  source: z.string().url(),
  sha256: z.string().nullable(),
  configured: z.boolean(),
  downloaded: z.boolean(),
  loaded: z.boolean(),
  warmed: z.boolean(),
  healthy: z.boolean(),
  contextLimit: z.number().int().positive().nullable(),
  generationLimit: z.number().int().positive().nullable(),
  lastSuccessfulInference: z.string().nullable(),
  measuredLatencyMs: z.number().nonnegative().nullable(),
  benchmarkVersion: z.string(),
  status: z.enum(["champion", "challenger"]),
});

export type ModelRegistryEntry = z.infer<typeof modelRegistryEntrySchema>;
