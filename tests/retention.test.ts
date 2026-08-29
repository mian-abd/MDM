import { describe, expect, it } from "vitest";
import { canPersistWithoutExplicitSelection, retentionPolicy } from "@/lib/privacy/retention";

describe("retention policy", () => {
  it("does not persist raw modalities by default", () => {
    expect(retentionPolicy.rawAudio.stored).toBe(false);
    expect(retentionPolicy.transientCanvasRaster.stored).toBe(false);
    expect(retentionPolicy.fullTranscript.stored).toBe(false);
  });

  it("requires explicit selection for portfolio artifacts", () => {
    expect(canPersistWithoutExplicitSelection("selectedPortfolioArtifact")).toBe(false);
    expect(canPersistWithoutExplicitSelection("structuredLearningRecord")).toBe(true);
  });
});
