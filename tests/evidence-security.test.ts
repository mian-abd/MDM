import { describe, expect, it } from "vitest";
import { LOST_BRAIN_SIGNAL_VERSION } from "@/lib/content/lost-brain-signal";
import { evaluateSignalTransfer } from "@/lib/learning/evidence";
import { validateQuestEvent } from "@/lib/learning/session-events";

describe("server-owned learning evidence", () => {
  it("scores the transfer relationship, not engagement", () => {
    expect(evaluateSignalTransfer({ type: "signal-transfer", sender: "wheel-sensor", pathway: "wire", receiver: "computer-motor", hintsUsed: 0 })).toEqual({ correct: true, quality: "strong" });
    expect(evaluateSignalTransfer({ type: "signal-transfer", sender: "wheel-sensor", pathway: "wire", receiver: "computer-motor", hintsUsed: 4 })).toEqual({ correct: true, quality: "partial" });
    expect(evaluateSignalTransfer({ type: "signal-transfer", sender: "wire", pathway: "wheel-sensor", receiver: "computer-motor", hintsUsed: 0 })).toEqual({ correct: false, quality: "insufficient" });
  });

  it("rejects browser attempts to forge validated mastery", () => {
    expect(validateQuestEvent({ verb: "validated", object: "transfer-evidence", result: { correct: true }, questVersion: LOST_BRAIN_SIGNAL_VERSION }).success).toBe(false);
  });

  it("rejects transcript or raster content in minimal events", () => {
    expect(validateQuestEvent({ verb: "submitted", object: "initial-model", result: { canvasObjects: 3, hasExplanation: true, transcript: "private speech" }, questVersion: LOST_BRAIN_SIGNAL_VERSION }).success).toBe(false);
    expect(validateQuestEvent({ verb: "started", object: "quest", result: { rasterDataUrl: "data:image/png;base64,secret" }, questVersion: LOST_BRAIN_SIGNAL_VERSION }).success).toBe(false);
  });

  it("accepts only the declared quest event shape", () => {
    const parsed = validateQuestEvent({ verb: "selected", object: "interest-path", result: { interestPath: "eye" }, questVersion: LOST_BRAIN_SIGNAL_VERSION });
    expect(parsed.success).toBe(true);
  });

  it("accepts atlas organ visits but rejects invented organ identifiers", () => {
    expect(validateQuestEvent({ verb: "interacted", object: "organ:pancreas", result: {}, questVersion: LOST_BRAIN_SIGNAL_VERSION }).success).toBe(true);
    expect(validateQuestEvent({ verb: "interacted", object: "organ:unknown", result: {}, questVersion: LOST_BRAIN_SIGNAL_VERSION }).success).toBe(false);
  });
});
