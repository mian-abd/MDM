# Implementation status

Status is intentionally conservative: **live** means usable in the deployed prototype; **implemented** means code exists but external provisioning is missing; **scripted** means a deterministic fixture demonstrates the intended path; **next** means design only.

## Learner and parent experience

| Capability | Status | Notes |
|---|---|---|
| Parent setup and local PIN | Live on Runloop | The default route opens the complete atlas after one compact setup card. |
| Complete nine-world organ dock | Live on Runloop | Brain, skin, heart, lungs, kidneys, intestine, eye, liver, and pancreas are visible immediately. |
| Explore / Systems / Learn | Live on Runloop | 3D specimen rotation, hotspots, sequences, lessons, and quick checks. |
| Lost Brain Signal quest | Implemented, not default | The deterministic quest components remain in the repository for reintegration. |
| Brain rotation, layers, region events, signal animation, snapshot bridge | Implemented | Full Brain Primer is live; the typed quest bridge belongs to the non-default quest flow. |
| Excalidraw prediction | Implemented, not default | Drawing evidence code exists but is not in the current atlas entry flow. |
| Push-to-talk and typed alternative | Live | Voice only listens after a tap. |
| Canvas VLM interpretation | Implemented | Requires provisioned Runloop gateway. Deterministic confirmation remains available. |
| Five-level hints, transfer, reflection | Implemented, not default | Fixed state and policy remain in the quest engine. |
| Parent activity summary | Live on Runloop | PIN gated; organ visits are explicitly not mastery evidence. |
| Evidence-based parent quest summary | Implemented, not default | Available in the quest flow, not the restored atlas route. |
| Longitudinal spaced retrieval | Next | BKT code exists; production longitudinal UX is not complete. |

## Models and routing

| Capability | Status | Notes |
|---|---|---|
| Deterministic fallback | Live | No key or network required. |
| Runloop-hosted MDM web app | Live | Public port-3000 tunnel on the sponsor Devbox. |
| Runloop model gateway | Implemented | Web hosting is active; open-model weights and inference gateway are not provisioned. |
| Qwen tutor and VLM | Candidate | Revisions/hashes must be resolved in the provisioned image. |
| faster-whisper, Kokoro, Qwen3Guard | Candidate | Service adapters and readiness states exist; no current warm-run claim. |
| ElevenLabs selected voice | Live on Runloop | Server-side voice request returned HTTP 200 audio; browser voice remains a fallback. |
| Adult cloud fallback | Implemented, disabled | Requires explicit Adult Demo policy and server configuration. |
| Child cloud fallback | Prohibited | Child Safe route cannot upgrade itself. |

## Evolution system

| Capability | Status | Notes |
|---|---|---|
| CandidateSpec schema and D1 records | Live code | An authenticated reviewer is required. |
| Reflex typed agent launcher | Implemented | No API credentials in current deployment. |
| Runloop deterministic execution contract + Axon event | Implemented | The web build ran remotely; a Forge/Axon candidate run is not claimed. |
| Fixed suites | Live on Runloop | Linux lint, typecheck, 23 tests, and production build passed in the sponsor Devbox. |
| Runloop Scenarios and protected external scorer | Next | Contract documented; remote Scenario IDs do not yet exist. |
| Automatic branch and PR | Implemented in agent prompt | Requires a configured Reflex agent and GitHub authority. |
| Automatic merge/publish/deploy | Not allowed | Human approval is the point of the design. |

## Submission rule

Demo fixtures may be used to keep the story moving, but the presenter must say when a result is deterministic or scripted. Do not describe a configured model, Blueprint, Scenario, Reflex agent, or Devbox execution as active until its immutable ID and result are recorded here.
