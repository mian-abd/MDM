import { createMachine } from "xstate";

export const questMachine = createMachine({
  id: "lost-brain-signal",
  initial: "hook",
  states: {
    hook: { on: { BEGIN: "elicit" } },
    elicit: { on: { SUBMIT_MODEL: "diagnose" } },
    diagnose: { on: { CONFIRM: "scaffold" } },
    scaffold: { on: { TEST_ROUTE: "transfer" } },
    transfer: { on: { SUBMIT_TRANSFER: "reflect" } },
    reflect: { on: { COMPLETE: "complete" } },
    complete: { type: "final" },
  },
});

export type QuestPhase =
  | "hook"
  | "elicit"
  | "diagnose"
  | "scaffold"
  | "transfer"
  | "reflect"
  | "complete";
