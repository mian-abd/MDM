# MDM — The Living Atelier

**A self-expanding, multimodal biology Primer for ages 8–11—built with Runloop Devboxes and a review-only Reflex evolution loop.**

[Live prototype](https://living-atelier.corajg.chatgpt.site/) *(currently owner-only)* · [Hackathon pull request](https://github.com/mian-abd/MDM/pull/1) · [Runloop sponsor devbox](https://platform.runloop.ai/devboxes/dbx_34Fl9AkEbk0TKmauwd4LD) *(workspace access required)*

MDM turns anatomy from a label atlas into a story the learner can change. In the complete **Lost Brain Signal** quest, a child predicts a route, draws over a brain snapshot, optionally explains aloud, tests the idea on an interactive 3D model, requests graduated clues, revises, and solves a transfer problem. Finishing the mystery unlocks a calm biology map with nine rotatable specimens plus Oxygen Relay and Fuel Journey concept previews.

The product thesis comes from the YC Primer vision: the system should learn from demonstrated understanding and grow its library over time. MDM does not infer personality or “learning style,” and agents cannot publish their own work.

## What judges can use today

| Experience | Status | Evidence |
|---|---|---|
| Parent setup → child handoff → one-action quest | **Live** | `components/primer-atelier.tsx`, `components/lost-signal-quest.tsx` |
| Drawing, typed response, push-to-talk, hints, 3D signal simulation, transfer, reflection | **Live** | Complete deterministic path works without an AI key |
| Brain plus heart, lungs, liver, pancreas, intestine, kidneys, skin, and eyes | **Live** | Owner-approved GLB assets in `public/models` |
| Parent PIN and evidence summary from quest or library | **Live** | Reports predictions, hint use, transfer, and revision—not time spent |
| Runloop open-model gateway | **Implemented; deployment credentials required** | `services/inference`, `content/models/model-lock.json` |
| Runloop isolated evaluation and Axon timeline | **Implemented; remote run not claimed** | `app/api/forge/candidates`, `forge/runloop` |
| Reflex candidate launch and PR-only policy | **Implemented; remote session not claimed** | `lib/server/reflex.ts`, `@runloop/reflex-client` |
| Autonomous quest publication | **Intentionally impossible** | Human review is a hard release boundary |

See [Implementation Status](docs/IMPLEMENTATION-STATUS.md) for the exact live/scripted/next distinction.

## The first 15 minutes

1. A parent chooses Child Safe or Adult Demo, enters a nickname, and creates a local PIN.
2. The child receives a quiet handoff: make a guess, test it, and change your mind.
3. Pulse, a touch signal, is lost. The child draws or explains a possible route.
4. Nori asks a confirming question instead of confidently grading ambiguous work.
5. The child rotates the brain and plays a sensory-to-movement signal.
6. A five-step hint ladder supports the child without immediately giving the answer.
7. A rover challenge checks transfer of sender → pathway → receiver.
8. The child reflects; the biology map unlocks.
9. A parent can open the evidence view from the quest or any unlocked world.

Only one primary child action is presented at a time. “Hook,” “diagnose,” “scaffold,” and other implementation terms never appear in the learner interface.

## Why Runloop is core—not a logo

MDM uses Runloop for two different workloads:

```mermaid
flowchart LR
  C[Child browser] --> P[Deterministic quest policy]
  P --> I[Runloop inference service]
  I --> T[Qwen tutor]
  I --> V[Qwen vision]
  I --> S[Whisper / Guard / Kokoro]
  P --> F[Curated fallback]

  A[Aggregate redacted gap] --> R[Reflex candidate session]
  R --> D[Runloop Devbox]
  D --> E[Fixed tests + Scenarios]
  E --> PR[Reviewable GitHub PR]
  PR --> H{Human approval}
  H -->|approve| L[Canary release]
  H -->|reject| X[Archive candidate]
```

### 1. Live open-model inference

The sponsor Devbox supplies the CPU and memory needed to keep the hackathon model stack away from the child’s device. The application contains a separately deployable FastAPI gateway with independent queues and truthful readiness reporting:

- `Qwen/Qwen3-4B-Instruct-2507` — short structured tutor decisions.
- `Qwen/Qwen3-VL-4B-Instruct` Q4 — checkpoint-based drawing interpretation.
- `faster-whisper small.en` CPU int8 — explicit push-to-talk transcription.
- `Qwen/Qwen3Guard-Gen-0.6B` — input and proposed-output classification plus hard product rules.
- `hexgrad/Kokoro-82M` — fixed-voice speech output.

The lock file deliberately marks unresolved revisions and hashes as candidates. `GET /models` distinguishes configured, downloaded, loaded, warmed, and healthy; it never describes a configured model as running. Child Safe routing can use only this open-model service or deterministic fallback. Adult Demo may use a separately configured cloud fallback.

### 2. Evolution Forge

A redacted aggregate signal such as “many simulated learners needed hint three” becomes a typed `CandidateSpec`. Reflex can open a background agent session against the exact MDM commit. That agent works in a Runloop Devbox, may touch only allowed files, and runs fixed type, test, build, accessibility, safety, provenance, and pedagogy gates. Axon/execution IDs and results are stored with the candidate. The output is a branch and PR—not a production mutation.

Runloop is the right primitive because Devboxes isolate agent work, Blueprints make environments reproducible, snapshots provide known baselines, Axons produce append-only event history, and Scenarios keep scoring outside the modifying environment. Details and proof paths are in [Runloop + Reflex Integration](docs/RUNLOOP-REFLEX.md).

## Reflex: the asynchronous live shadow

Reflex is intentionally outside the child-turn latency path. `@runloop/reflex-client` creates a typed background session only after an adult or aggregate threshold requests a candidate. The prompt contains the base commit, aggregate evidence, allowed files, approved sources, required suites, and release target. It explicitly excludes names, transcripts, drawings, audio, secrets, migrations, and evaluation-gate edits.

Configured credentials are required to launch a real session:

```text
ENABLE_REMOTE_FORGE=1
FORGE_REVIEWER_ID=<authenticated reviewer>
REFLEX_API_KEY / REFLEX_ORGANIZATION_ID
REFLEX_BLUEPRINT_ID
RUNLOOP_API_KEY
RUNLOOP_BLUEPRINT_ID or RUNLOOP_FORGE_DEVBOX_ID
RUNLOOP_WORKSPACE_DIR=/workspace/MDM
```

No Runloop or Reflex credentials are committed or currently configured in the production Sites deployment. The Sites project is owner-only until the owner explicitly approves public sharing. The linked sponsor Devbox requires the sponsor workspace login; the GitHub repository is the portable source of truth a judge or Claude can inspect and clone.

## Architecture and safety boundary

- Next.js/React/TypeScript on Sites, with D1 and R2 bindings.
- XState-compatible deterministic quest phases and server revisions.
- React Three Fiber/Three.js plus the same-origin Brain Primer bridge.
- Excalidraw for open drawing scenes and explicit snapshot checkpoints.
- Zod contracts for sessions, tutor moves, tools, and forge candidates.
- Server-only provider adapters; no provider secret ships to the browser.
- Adult PIN gate and parent-owned pseudonymous learner records.
- Raw audio, unsaved canvas rasters, and full transcripts are not persisted by the default path.
- No medical diagnosis, mental-health inference, ads, social graph, public child profile, or autonomous publishing.

If an inference provider is cold, unavailable, malformed, or slow, authored copy keeps the quest completable. Models recommend one move; policy code owns transitions, hints, tool authorization, safety, and mastery evidence.

## Run locally

Requirements: Node 22.13+ and pnpm.

```bash
pnpm install
pnpm dev
```

No keys are required for the full deterministic quest.

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

Optional provider variables are documented in `.env.example`. Never place child data or secrets in committed environment files. ElevenLabs is Adult Demo-only; Child Safe remains on Runloop/browser speech. The requested ElevenLabs library voice requires a paid API plan, so the app currently falls back safely when that provider returns `payment_required`.

## Repository map

```text
app/                         UI routes and server APIs
components/                  Story quest, parent evidence, drawing, voice, 3D, biology map
content/benchmarks/          Reviewer-controlled pedagogy holdouts
content/manifests/           Scientific and asset provenance
content/models/              Auditable champion/candidate model manifest
forge/runloop/               Blueprint contracts and CandidateSpec schema
lib/learning/                Quest machine and deterministic mastery model
lib/safety/                  Moderation, redaction, and tool policy
lib/server/reflex.ts         Typed Reflex candidate launcher
services/inference/          Runloop-hosted CPU inference gateway
tests/                       State, safety, routing, retention, and policy tests
```

## Demo and review material

- [Three-minute judging script](docs/HACKATHON-DEMO.md)
- [Runloop + Reflex integration](docs/RUNLOOP-REFLEX.md)
- [Implementation status](docs/IMPLEMENTATION-STATUS.md)
- [Runloop inference runbook](docs/RUNLOOP-INFERENCE.md)
- [Privacy and research governance](docs/PRIVACY-AND-RESEARCH.md)
- [Asset audit](docs/ASSET-AUDIT.md)
- [Full implementation plan](docs/IMPLEMENTATION-PLAN.md)

## Provenance and research status

The nine current GLB specimens and rendering references come from `thebuggeddev/anatomy` commit `8c0e6f321a47f895ae58ce098028b92774733ee9` under direct hackathon permission from the owner. Permission is recorded separately from an open-source license; public release still requires a durable rights record for every asset. Scientific claims need source-level review before a child study.

MDM is a research prototype, not medical advice, diagnosis, therapy, or a teacher replacement. A real child pilot requires educator, accessibility, security, legal, and ethics review; affirmative parent permission and age-appropriate assent; and deletion/retention validation in the deployed environment.
