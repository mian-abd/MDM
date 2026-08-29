import { describe, expect, it } from "vitest";
import { applyForgetting, demoSkillState, updateMastery } from "@/lib/learning/bkt";

describe("Bayesian knowledge tracing", () => {
  it("updates only from sufficient validated evidence", () => {
    expect(updateMastery(demoSkillState, "insufficient")).toEqual(demoSkillState);
    expect(updateMastery(demoSkillState, "strong").probabilityMastery).toBeGreaterThan(demoSkillState.probabilityMastery);
  });

  it("is deterministic for the same observation time", () => {
    const time = new Date("2026-08-29T12:00:00.000Z");
    expect(updateMastery(demoSkillState, "partial", time)).toEqual(updateMastery(demoSkillState, "partial", time));
  });

  it("applies forgetting without collapsing mastery to zero", () => {
    const forgotten = applyForgetting({ ...demoSkillState, probabilityMastery: 0.9 }, 30);
    expect(forgotten.probabilityMastery).toBeGreaterThan(0);
    expect(forgotten.probabilityMastery).toBeLessThan(0.9);
    expect(forgotten.uncertainty).toBeGreaterThan(demoSkillState.uncertainty);
  });
});
