# Runloop + Reflex: judge-facing integration

This document separates implemented code from provisioned infrastructure. It is designed so a judge can trace every Runloop/Reflex claim to a file, endpoint, or external resource.

## Current external resources

- Shipping repository: <https://github.com/mian-abd/MDM>
- Review branch/PR: <https://github.com/mian-abd/MDM/pull/1>
- Runloop sponsor Devbox: <https://platform.runloop.ai/devboxes/dbx_34Fl9AkEbk0TKmauwd4LD> (requires access to the sponsor workspace)
- Public Runloop-hosted application: <https://3000-f9w4pzp63aax2obtqeqvray1bbkihibdrukointsozslupdvotf.tunnel.runloop.ai/>
- Sites prototype: <https://living-atelier.corajg.chatgpt.site/> (currently owner-only; public sharing requires explicit owner approval)

The linked Devbox is an 8-core x86 machine with 32 GB system memory. It now contains `/home/user/MDM`, checks out the shipping feature branch, passes Linux lint/typecheck/tests/build, and serves the application through the existing public port-3000 tunnel. The selected ElevenLabs secret is stored only in the ignored Devbox runtime environment; it is not committed. The repository’s inference Blueprint requests 64 GB custom storage, but this document does **not** claim that the open-model Blueprint has been provisioned. No `RUNLOOP_*` or `REFLEX_*` variables are configured in the Sites mirror.

### What is running versus ready to provision

| Layer | Current proof |
|---|---|
| MDM web application | **Running on Runloop** at the public tunnel above |
| Runloop Linux verification | **Passed**: lint, typecheck, 23 tests, and production build |
| ElevenLabs adult-demo narration | **Running** through the server route; selected voice returned HTTP 200 audio from the Devbox |
| Open Qwen/Whisper/Guard/Kokoro gateway | **Implemented, not provisioned/warm** |
| Reflex candidate session | **Implemented, not launched**; organization, persona, Blueprint, and authenticated reviewer configuration are still required |
| Automated merge or publication | **Intentionally unavailable** |

## Why there are two Runloop loops

### Runtime inference

`services/inference` is a separately deployable FastAPI gateway intended to run on the 32 GB Devbox. Browser requests never address model processes directly. The Sites application authenticates to the gateway, validates its structured response, applies product policy, and falls back to authored behavior on any failure.

Trace it:

| Concern | Implementation |
|---|---|
| CPU image and process entrypoint | `services/inference/Dockerfile`, `services/inference/serve.sh` |
| Tutor, VLM, ASR, TTS, and guard adapters | `services/inference/app.py` |
| Revision/quantization/license manifest | `content/models/model-lock.json` |
| 8 CPU / 32 GB / 64 GB requested profile | `forge/runloop/inference-blueprint.json` |
| Server-only call boundary | `lib/server/inference.ts` |
| Honest model status | `app/api/inference/models/route.ts` |
| Child Safe vs Adult Demo policy | `lib/learning/session-runtime.ts`, `lib/server/tutor.ts`, and routing tests |

The champion list remains a candidate until the provisioned artifact records upstream revisions and SHA-256 values. That is deliberate: configuration is not evidence that a model is downloaded, loaded, warm, or healthy.

### Evolution Forge

The Forge turns aggregate, redacted gaps into review-only proposals:

1. An authenticated adult sends a schema-validated candidate request.
2. `app/api/forge/candidates/route.ts` checks `ENABLE_REMOTE_FORGE` and reviewer identity.
3. If Reflex credentials exist, `lib/server/reflex.ts` creates a background agent against an exact MDM base commit.
4. The prompt limits sources, skills, files, output, and required suites. It forbids raw child data, secrets, migrations, holdout edits, merging, and publishing.
5. Runloop executes deterministic checks in an isolated Devbox and writes events to an Axon.
6. Candidate state can become `awaiting_review`; it cannot become deployed from this endpoint.
7. A human reviews the branch, report, provenance, and preview through the normal GitHub/Sites path.

Trace it:

| Concern | Implementation |
|---|---|
| Typed request boundary | `forge/runloop/CandidateSpec.schema.json` and API Zod schema |
| Reflex API client | `@runloop/reflex-client` in `lib/server/reflex.ts` |
| Runloop SDK and Axon events | `@runloop/api-client` in `app/api/forge/candidates/route.ts` |
| Reproducible evaluator environment | `forge/runloop/blueprint.json` |
| Fixed content/pedagogy cases | `content/benchmarks` |
| Human review state | `candidate_releases` D1 table and candidate status route |

## Runloop primitives used by the design

- **Devboxes** isolate code/model execution from the child-facing application.
- **Blueprints** specify a repeatable image and launch contract.
- **Snapshots** are the intended warm baseline after dependencies and weights are verified.
- **Code mounts** make an exact MDM revision available at boot.
- **Axons** provide append-only, ordered execution history.
- **Scenarios** keep scorer logic and reference outputs outside the modifying environment.
- **Agent Gateway** is the planned Adult Demo-only cloud provider boundary.

Official references: [Runloop platform features](https://docs.runloop.ai/docs/overview/runloop-features), [Runloop Scenarios](https://docs.runloop.ai/docs/benchmarks/creating-scenarios), and [Reflex SDK](https://github.com/runloopai/reflex-os).

## Provisioning checklist

1. Create a Runloop Blueprint from `forge/runloop/inference-blueprint.json`.
2. Mount or clone `mian-abd/MDM` at the reviewed commit into `/workspace/MDM`.
3. Build the inference image, resolve every model revision/hash, and update `model-lock.json` in a reviewed PR.
4. Run `/health`, `/ready`, `/models`, and the warm-up suite; snapshot the disk only after all pass.
5. Create an authenticated tunnel for port 8080 and store both tokens server-side.
6. Configure the Sites deployment with the tunnel binding and Runloop credentials; never commit them.
7. Run deterministic, one-model-down, cold-resume, and malformed-output paths.
8. Create a separate Forge Blueprint with no production database credentials.
9. Configure Reflex organization, persona/model, and Blueprint IDs.
10. Run one synthetic `CandidateSpec`, inspect its Axon/execution trace, branch, PR, and fixed scores.

## What the submission should demonstrate

The strongest category demo is not “we put an LLM on a big machine.” It is the closed, governed loop:

`child evidence → redacted aggregate gap → Reflex proposal → Runloop isolated evaluation → reviewable PR → human approval`

That loop is unusual because it treats product evolution as evaluated software/content, not as an unrestricted prompt writing directly into a child’s experience.

## Remaining activation work

Runloop web hosting and Linux verification are active. The remaining blockers apply only to the open-model and Evolution Forge layers: model weights/revisions must be resolved and warmed, and Reflex still needs its organization, persona/model, Blueprint, reviewer identity, and GitHub branch authority. Until those immutable IDs and results are recorded, the submission should describe those two layers as implemented activation paths—not completed remote agent/model runs.
