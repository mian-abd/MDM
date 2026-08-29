export const retentionPolicy = {
  rawAudio: { stored: false, failureCleanupHours: 1 },
  transientCanvasRaster: { stored: false, failureCleanupHours: 24 },
  fullTranscript: { stored: false, failureCleanupHours: 24 },
  structuredLearningRecord: { inactiveAccountMonths: 12 },
  selectedPortfolioArtifact: { untilExplicitDeletion: true },
  deletedRecordBackups: { expiryDays: 30 },
} as const;

export type RetentionClass = keyof typeof retentionPolicy;

export function canPersistWithoutExplicitSelection(kind: RetentionClass) {
  return kind === "structuredLearningRecord";
}
