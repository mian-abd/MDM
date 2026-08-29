import { createActor } from "xstate";
import { describe, expect, it } from "vitest";
import { questMachine } from "@/lib/learning/quest-machine";

describe("deterministic quest machine", () => {
  it("cannot skip diagnosis, scaffolding, transfer, or reflection", () => {
    const actor = createActor(questMachine).start();
    actor.send({ type: "BEGIN" });
    actor.send({ type: "SUBMIT_TRANSFER" });
    expect(actor.getSnapshot().value).toBe("elicit");
    actor.send({ type: "SUBMIT_MODEL" });
    actor.send({ type: "CONFIRM" });
    actor.send({ type: "TEST_ROUTE" });
    actor.send({ type: "SUBMIT_TRANSFER" });
    actor.send({ type: "COMPLETE" });
    expect(actor.getSnapshot().value).toBe("complete");
  });
});
