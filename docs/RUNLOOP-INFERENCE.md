# Runloop inference runbook

## What the premium devbox changes

The selected Runloop machine supplies 8 x86 CPU cores, 32 GB system RAM, 16 GB disk, and an eight-hour maximum in the screenshot. It does not show a GPU. The production blueprint therefore requests 64 GB disk for model weights and uses CPU-friendly quantized models. A GPU profile can be added later without changing the browser or tutor contracts.

Runloop now has two deliberately separate jobs:

1. **Live inference service:** a long-lived, authenticated tunnel serving constrained speech, vision/tutor, safety, and voice endpoints.
2. **Evolution Forge:** short-lived or explicitly selected devboxes that run code/content checks and send lifecycle events to Axon. They never receive child artifacts.

## Default CPU-32 GB profile

| Role | Candidate model | Runtime | Reason |
|---|---|---|---|
| Vision + tutoring move | `qwen3-vl:4b-instruct-q4_K_M` | Ollama | Small multimodal model that fits a CPU-only 32 GB host with room for the API and speech models. |
| Speech recognition | `faster-whisper small.en`, int8 | CTranslate2 | Practical English prototype profile; loaded lazily. |
| Speech synthesis | `hexgrad/Kokoro-82M` | Kokoro Python | Small, local, streamed WAV response. |
| Safety | Deterministic policy in the hot path; Qwen3Guard candidate | Python/application rules | Safety remains layered and must not depend on one generative model. |

These are **candidate locks**, not release attestations. During provisioning, resolve immutable upstream revisions, hash every downloaded model/object, update `content/models/model-lock.json`, and re-run the golden set before exposing the service to children.

## Provisioning sequence

1. Create a Runloop Blueprint from `forge/runloop/inference-blueprint.json` or reproduce its 8 CPU / 32 GB RAM / 64 GB disk profile.
2. Build `services/inference/Dockerfile` as the Blueprint context. It pins Ollama 0.33.2 and verifies the official Linux archive checksum before installing Python dependencies.
3. Copy this repository into `/workspace/cerebrum-atelier` or mount a signed snapshot there for Forge; the live image needs only `services/inference`.
4. Set `ATELIER_GATEWAY_TOKEN` as a Runloop secret and start `services/inference/serve.sh` as the service entrypoint.
5. Wait for `/ready` to report the model service is reachable; `/health` only proves the gateway process is alive.
6. Enable an **authenticated** Runloop tunnel for port 8080. Keep its tunnel bearer token and the independent gateway token server-only.
7. Configure the Sites runtime with `RUNLOOP_INFERENCE_URL`, `RUNLOOP_INFERENCE_TOKEN`, and `RUNLOOP_INFERENCE_GATEWAY_TOKEN`.
8. Send synthetic tutor and canvas fixtures through the deployed `/api/inference/status`, `/api/sessions/{id}/turns`, and `/api/canvas/analyze` routes before a family demo.

## Service contract

The FastAPI service exposes `/health`, `/ready`, `/models`, `/v1/tutor-decide`, `/v1/canvas-observe`, `/v1/transcribe`, `/v1/moderate`, and `/v1/speak`. Tutor and canvas endpoints enforce request size limits, JSON response shapes, bounded concurrency, and no persistence. The app validates the returned `TutorMove` again, authorizes tools against the current quest step, and falls back to OpenAI or deterministic content when the service is unavailable.

The tunnel bearer and `x-atelier-gateway-token` are intentionally distinct. If the tunnel layer consumes `Authorization`, the application service still has its own credential. Never put either token in client JavaScript.

## Forge connection

For the devbox already launched by a sponsor, set `RUNLOOP_FORGE_DEVBOX_ID` to that exact `dbx_…` identifier and `RUNLOOP_WORKSPACE_DIR` to the repository directory. Otherwise provide `RUNLOOP_BLUEPRINT_ID`; the API will create an 8/32/64 custom devbox. Also set `RUNLOOP_API_KEY`, `FORGE_REVIEWER_ID`, and `ENABLE_REMOTE_FORGE=1`.

The candidate route launches `pnpm typecheck && pnpm test && pnpm build` asynchronously, persists its execution and Axon identifiers, and stays `running`. The status route retrieves the real exit status and log tail. Only exit code zero moves a candidate to `awaiting_review`; only an authenticated allowlisted reviewer can record approval; publication remains a separate blocked action.

## Operational limits

- Start with one concurrent multimodal generation and measure p50/p95 before increasing it.
- Keep a warm model only during the demo window; otherwise use the Runloop idle/suspend lifecycle.
- Treat the 1.5-second first-audio target as a measurement goal, not a promise on CPU. Stream captions immediately and retain curated text fallback.
- Do not send raw child audio, drawings, transcripts, names, or disclosures to Forge or Axon.
- Do not call the current Forge “Reflex.” The installed Runloop SDK exposes devboxes, executions, scenarios, benchmarks, and Axon; no Reflex run API is present in this implementation.
