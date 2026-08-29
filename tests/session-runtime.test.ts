import { describe, expect, it } from "vitest";
import { nextQuestPhase, providerPolicyForAudience } from "@/lib/learning/session-runtime";

describe("server-authoritative quest runtime", () => {
  it("never enables cloud fallback for child-safe sessions", () => {
    expect(providerPolicyForAudience("child_safe")).toEqual({ openModelsOnly: true, cloudFallback: false, updatesLearnerRecord: true });
    expect(providerPolicyForAudience("adult_demo").updatesLearnerRecord).toBe(false);
  });

  it("requires evidence before deterministic transitions", () => {
    expect(nextQuestPhase("elicit", "submit_model", { hasInitialModel: false })).toBeNull();
    expect(nextQuestPhase("elicit", "submit_model", { hasInitialModel: true })).toBe("diagnose");
    expect(nextQuestPhase("transfer", "submit_transfer", { transferPathway: "Rock" })).toBeNull();
    expect(nextQuestPhase("transfer", "submit_transfer", { transferPathway: "Wire" })).toBe("reflect");
  });

  it("ignores actions that do not belong to the authoritative phase", () => {
    expect(nextQuestPhase("hook", "complete_test", {})).toBeNull();
  });
});
