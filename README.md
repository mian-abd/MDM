# The Living Atelier

The Living Atelier is an ages 8–11, parent-led STEM research prototype. Its first complete quest, **Lost Brain Signal**, asks a child to predict, draw, explain, manipulate a 3D systems model, test evidence, transfer the idea to a rover, and reflect on what changed.

This implementation is intentionally honest about its boundaries: it is not medical advice, a diagnostic product, a personality profiler, or a teacher replacement. The AI may recommend one constrained tutoring move. Deterministic application code controls progression, hint order, tool authorization, safety fallbacks, and mastery updates.

**Live demo:** [Open The Living Atelier on Runloop](https://3000-f9w4pzp63aax2obtqeqvray1bbkihibdrukointsozslupdvotf.tunnel.runloop.ai/)

Start with the Runloop-hosted build above for the hackathon experience. It is the judge-facing deployment of the finalized `mdm/main` revision; the former ChatGPT-hosted site is not the primary demo link.

## About the live build

The public website is hosted on the Runloop sponsor Devbox, which serves the current GitHub `main` revision and its interactive biology worlds. The deployment is kept reproducible from the repository commit and is the canonical place to try the product:

[Launch the hosted website](https://3000-f9w4pzp63aax2obtqeqvray1bbkihibdrukointsozslupdvotf.tunnel.runloop.ai/)

Runloop provides the live application host and the isolated Evolution Forge environment described below. Open-model inference and deterministic fallbacks keep the child-facing experience available even when an optional provider is unavailable.

## Included Brain Explorer

The merged interactive brain companion is bundled at `public/brain-primer/` and is shown by the Atelier at `/brain-primer/index.html`. Its source history—including the Apple Pencil tools, Nori guide, Yaya family agreement, Brain Stars, and parent-approved reward flow—is preserved in this repository's merge history.

## What is implemented

 -A responsive **React + TypeScript** learning workspace with a quest rail, center canvas and 3D lab, evidence notebook, and tutor panel.

- A parent-to-child handoff protected by a **local adult PIN**, with three story doorways—**eye, skin, or memory**—that alter the opening specimen and narration.

- The Anatomy repository’s exact **nine GLB specimens** and Three.js rendering pipeline, including its original lighting, camera, transitions, hotspot geometry, rotation, layers, and cross-section controls.

- **Excalidraw** for arrows, shapes, labels, undo, and open-scene semantics.

- An **XState quest machine** that requires: **prediction → confirmation → scaffolding → transfer → reflection**.

- **Push-to-talk browser speech** with captions and a complete typed path, ensuring learners can always participate without speaking.

- **ElevenLabs** integration for a more natural, human-centered AI voice, with Kokoro and browser/typed experiences retained as resilient voice fallbacks.

- Five-level hint ladders and **deterministic offline fallbacks**.

- **Bayesian Knowledge Tracing** with explicit slip, guess, learning, forgetting, uncertainty, and review date.

- A parent dashboard showing evidence, uncertainty, retention promises, export, and deletion controls.

- **D1 persistence** for parent-scoped sessions, redacted events, skill states, portfolio metadata, and Forge candidates.

- **R2 storage only** for an explicitly selected portfolio artifact.

- Structured tutor, canvas-analysis, realtime-capability, quest, parent, portfolio, and Forge endpoints.

## Runloop Evolution Forge

- A provider router that prefers a **Runloop-hosted open-model service**, can fall back to **OpenAI Responses** with `store: false`, and always retains a deterministic no-key path.

- A CPU-oriented **Runloop inference service** for **Qwen3-VL 4B Q4**, faster-whisper `small.en`, **Kokoro 82M**, and deterministic moderation; every model remains a candidate until its provisioned revision and hash are locked.

- **Reflex guardrails** that secure this child-focused learning experience through deterministic moderation, constrained workflows, structured response boundaries, and fixed policy gates. Reflex keeps tutor and agent behavior safely within the active quest and prevents unsafe or ungrounded interaction paths.

- A **Runloop Forge + Axon** integration using the official TypeScript SDK, asynchronous executions, fixed gates, authenticated reviewer allowlisting, and **no self-publication**.

- Fixed **content, safety, state-machine, retention, and mastery tests**.

-The forge is separate from the live tutor. It creates isolated candidates from aggregate gaps and produces review artifacts. A candidate begins as `running`; only the retrieved Runloop execution result may move it to `awaiting_review`. Remote execution requires:

```text
RUNLOOP_API_KEY
RUNLOOP_BLUEPRINT_ID or RUNLOOP_FORGE_DEVBOX_ID
RUNLOOP_WORKSPACE_DIR
FORGE_REVIEWER_ID matching the authenticated Sites user
ENABLE_REMOTE_FORGE=1
```

The blueprint policy, input boundary, and candidate contract are in [`forge/runloop`](forge/runloop). A private example candidate is included at [`content/candidates/signal-relay-rescue.json`](content/candidates/signal-relay-rescue.json), but it is not evidence that a remote run passed. Approval changes review state only; it cannot publish, merge, deploy, migrate, or alter its own holdouts.

The 32 GB machine shown by Runloop is system RAM on an 8-core x86 CPU, not GPU VRAM. The default profile therefore uses quantized small models and controlled concurrency. See [the Runloop inference runbook](docs/RUNLOOP-INFERENCE.md) and [the updated implementation plan](docs/IMPLEMENTATION-PLAN.md).


## Run locally

Requirements: Node 22.13 or later and pnpm.

```bash
pnpm install
pnpm dev
```

The entire quest is playable without provider credentials. Copy `.env.example` to your environment only for optional provider-backed tutoring, realtime voice, or Runloop execution.

```bash
pnpm typecheck
pnpm test
pnpm build
```

On the current Windows host, a production build succeeds, but the local Cloudflare Workers runtime may require the current Microsoft Visual C++ Redistributable before `pnpm dev` can boot Miniflare.

## Safety architecture

Live flow:

1. The browser runs the published quest state machine.
2. A structured turn may be sent to the server; the default voice path does not upload raw audio.
3. The server verifies the parent-owned session and rejects a turn whose client phase is stale.
4. Input moderation and redaction occur before persistence.
5. A Runloop or OpenAI response, when enabled, must match the same `TutorMove` schema.
6. The policy layer rejects tools outside the current step’s whitelist.
7. If every provider path fails, the curated deterministic move is used.
8. Only the server evidence endpoint—not a browser event—can update mastery.

The application stores no raw audio, full transcript, or unsaved canvas raster in the default path. See [privacy and research controls](docs/PRIVACY-AND-RESEARCH.md).

## Provenance

The active app uses the exact owner-approved model and rendering files from [`thebuggeddev/anatomy`](https://github.com/thebuggeddev/anatomy) at commit `8c0e6f321a47f895ae58ce098028b92774733ee9`. Permission was supplied directly by the repository owner for this hackathon use; this is recorded separately from an open-source license. See the [asset audit](docs/ASSET-AUDIT.md) and [quest provenance manifest](content/manifests/lost-brain-signal.provenance.json).

The original single-file prototype is preserved at [`archive/original-prototype.html`](archive/original-prototype.html). Root-level historical assets are retained for local audit only and are not served because they are outside `public/`.

## Key paths

```text
app/                         Application routes and APIs
components/                  Child, parent, forge, drawing, voice, and 3D UI
lib/content/                 Versioned quest schemas and published quest
lib/learning/                Quest machine and mastery model
lib/safety/                  Moderation, redaction, and tool policy
content/benchmarks/          Reviewer-controlled pedagogy holdout
content/manifests/           Source and license provenance
content/candidates/          Human-reviewable private candidate
forge/runloop/               Blueprint contract and CandidateSpec schema
services/inference/          Runloop-hosted open-model gateway
tests/                       Deterministic acceptance tests
```

## Before a child study

- Complete educator, accessibility, subject-matter, legal, and security review.
- Obtain an institutional determination where required, parent permission, and child assent.
- Replace the demo platform identity with the production parent-account policy.
- Validate deletion and backup expiry against the deployed storage configuration.
- Run the multimodal golden set with consented or synthetic child-like speech and drawings.
- Test on representative Chromebooks and tablets against the latency and frame-rate gates.
- Keep all shared quest, prompt, model-policy, code, and deployment changes behind recorded human approval.
