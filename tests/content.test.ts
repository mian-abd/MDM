import { describe, expect, it } from "vitest";
import { lostBrainSignalQuest } from "@/lib/content/lost-brain-signal";
import { questPackSchema } from "@/lib/content/types";

describe("published quest content", () => {
  it("validates against the immutable QuestPack schema", () => {
    expect(questPackSchema.parse(lostBrainSignalQuest).version).toBe("1.1.0");
  });

  it("keeps hint ladders in pedagogical order", () => {
    const expected = ["attention", "recall", "partial", "worked-example", "explanation"];
    for (const step of lostBrainSignalQuest.steps.filter((item) => item.hintLadder.length > 0)) {
      expect(step.hintLadder.map((hint) => hint.kind)).toEqual(expected);
    }
  });

  it("never grants tools outside the public whitelist", () => {
    const tools = lostBrainSignalQuest.steps.flatMap((step) => step.allowedTools);
    expect(tools).not.toContain("publish_content");
    expect(tools).not.toContain("set_mastery");
  });

  it("offers bounded interest paths that all return to the same learning objective", () => {
    expect(lostBrainSignalQuest.storyWorld.interestChoices.map((choice) => choice.id)).toEqual(["eye", "skin", "memory"]);
    expect(new Set(lostBrainSignalQuest.storyWorld.interestChoices.map((choice) => choice.organId))).toEqual(new Set(["eyeball", "skin", "brain"]));
    expect(lostBrainSignalQuest.storyBeats.at(-1)?.phase).toBe("complete");
  });
});
