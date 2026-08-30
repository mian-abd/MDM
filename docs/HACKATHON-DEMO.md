# Three-minute hackathon demo

## Before judges arrive

- Open the [live prototype](https://living-atelier.corajg.chatgpt.site/) and verify the first screen.
- Keep the [MDM pull request](https://github.com/mian-abd/MDM/pull/1) and [Runloop Devbox](https://platform.runloop.ai/devboxes/dbx_34Fl9AkEbk0TKmauwd4LD) open in separate tabs.
- Use **Adult Demo**. It never updates a real child record.
- Keep the deterministic path available. Do not wait on a cold model during the three-minute story.

## 0:00–0:25 — The thesis

“MDM is a biology Primer that does not start by telling a child facts. It asks them to build an idea, test it, change it, and prove transfer. Runloop lets us host private open models and safely evolve the content; Reflex proposes improvements, but humans remain the publisher.”

Show the parent setup, choose Adult Demo, enter a nickname/PIN, and hand the device to the judge.

## 0:25–1:35 — The learner loop

1. On the quiet handoff, click **I’m ready to meet Pulse**.
2. Explain that only one primary action appears at a time.
3. Enter the drawing step; sketch an incomplete arrow and add a short explanation.
4. Choose the skin sensor after Nori asks for confirmation.
5. Play the 3D signal. Request a clue once to show graduated help.
6. Solve the rover transfer with **Wire**.
7. Reflect and restore Pulse.

Say: “The model can recommend a move, but code owns state, safety, hints, and evidence. If every model fails, this same quest still completes.”

## 1:35–2:05 — A world, not one brain demo

Open the biology map. Show:

- Oxygen Relay across lungs and heart.
- Fuel Journey across intestine, liver, and pancreas.
- The nine-model body library.

Call these two items **concept previews**, not complete adaptive quests.

Open **Parent**, enter the PIN, and point to prediction, hint, transfer, and revision evidence. Say: “We never turn clicks into a personality profile.”

## 2:05–2:50 — The Runloop/Reflex category story

Open `docs/RUNLOOP-REFLEX.md` in GitHub and show the Runloop Devbox.

“The live loop runs small open models in a Runloop Devbox. The evolution loop receives only aggregate redacted gaps. Reflex starts a background candidate at an exact commit; Runloop evaluates it in an isolated Devbox against protected tests and Scenarios; the result is a PR and an Axon trace. It still cannot merge or publish.”

Show these files:

- `services/inference/app.py`
- `content/models/model-lock.json`
- `lib/server/reflex.ts`
- `app/api/forge/candidates/route.ts`
- `forge/runloop/blueprint.json`

If no remote execution is configured, say so: “The integration is implemented; sponsor credentials still need to be attached. This screen is the deterministic recovery path, not a fabricated remote result.”

## 2:50–3:00 — Close

“Today: one complete quest, two system previews, nine models, and a governed evolution architecture. Next: the Forge produces the first fully sourced biology quest candidate and proves that a Primer can grow without giving an agent the keys to a child’s education.”

## Judge questions

**Why Runloop?** Isolated CPU inference, reproducible Devboxes, snapshots, Axon traces, and Scenarios are exactly the boundary between generation and trustworthy release.

**Why Reflex?** It is asynchronous background product improvement—not a latency dependency or an unrestricted child chatbot.

**What is actually running?** Use the status table in `docs/IMPLEMENTATION-STATUS.md`. Never overclaim.

**Why not optimize engagement?** The product records demonstrated prediction, revision, transfer, and uncertainty. Voluntary return matters, but learning evidence is the target.
