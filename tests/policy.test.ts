import { describe, expect, it } from "vitest";
import { validateTutorMove } from "@/lib/safety/policy";
import { moderateChildText, redactSensitiveText } from "@/lib/safety/policy";

describe("runtime tutor policy", () => {
  it("rejects tool calls outside the current quest step", () => {
    const result = validateTutorMove(
      {
        intent: "hint",
        childFacingText: "Try a clue.",
        toolCalls: [{ tool: "advance_quest_step", arguments: {} }],
        safety: { allowed: true, reason: "test" },
        groundingReferences: [],
        evaluationReason: "test",
      },
      ["offer_hint"]
    );
    expect(result.valid).toBe(false);
  });

  it("uses a trusted-adult boundary for dangerous or medical requests", () => {
    expect(moderateChildText("what medicine should i take").allowed).toBe(false);
    expect(moderateChildText("I think the signal starts at the sensor").allowed).toBe(true);
  });

  it("redacts common direct identifiers before event logging", () => {
    const redacted = redactSensitiveText("email me at child@example.com or 415-555-0123");
    expect(redacted).not.toContain("child@example.com");
    expect(redacted).not.toContain("415-555-0123");
  });
});
