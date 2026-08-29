# The Living Atelier — updated implementation plan

## Product promise

The Living Atelier is a parent-led biology story world for ages 8–11, aimed at the YC Primer vision: a patient tutor that grows with a child by remembering demonstrated skills and unfinished questions. The first experience is not an anatomy catalog or an AI chat. It is a 15–20 minute mystery in which the child chooses a doorway, makes a visible model before instruction, tests that model against a 3D specimen, transfers the underlying idea, and explains a revision.

The system records task evidence, not personality, emotion, learning-style, or mental-health profiles. It is a research prototype, not medical advice, diagnosis, therapy, a companion, or a teacher replacement.

## First-use journey

1. A parent reads the short privacy/AI explanation, enters a nickname, and creates a four-digit adult-view PIN.
2. The child meets Pulse, a fictional body signal, and chooses an eye, skin, or memory doorway. This changes the opening specimen and story callback while preserving the same systems objective.
3. Before Nova explains, the child draws, labels, types, or speaks a pathway. The drawing remains intact when switching to 3D.
4. When the drawing is ambiguous, Nova offers two interpretations and asks the child to confirm the intended direction.
5. The child rotates and selects licensed/permissioned 3D structures, asks for graduated clues, and compares at least two pieces of evidence.
6. A rover problem tests sender → pathway → receiver without body-part wording. Only this server-validated transfer evidence may update mastery.
7. The child reflects on what changed and why. World memory retains only the chosen doorway, discoveries, representations used, unresolved mysteries, and current story beat.
8. The parent sees evidence, uncertainty, review timing, and deletion/export controls. Adult and Forge surfaces require the local PIN; paid Forge execution additionally requires server-side reviewer authorization.

## Implemented vertical slice

- React/TypeScript/Vinext application with XState quest progression.
- Exact owner-approved Anatomy GLBs, thumbnails, Draco assets, viewer behavior, hotspots, camera controls, layers, and cross-sections.
- Excalidraw canvas with a typed fallback and preserved scene during model switching.
- Parent-owned pseudonymous sessions, persisted server phase, strict event vocabulary, world memory, evidence records, BKT updates, and deletion/export paths.
- Provider-neutral `TutorObservation` and `TutorMove` contracts with phase verification, moderation, tool authorization, stale-response cancellation, and deterministic fallbacks.
- Runloop-hosted open-model service plus optional OpenAI fallback.
- Real asynchronous Runloop Forge lifecycle with Axon events, fixed command gates, reviewer allowlisting, and a hard publication boundary.

## Architecture

### Browser

The browser renders published content, runs the deterministic state machine, maintains ephemeral drawing/speech state, and executes only whitelisted scene actions. It cannot update mastery, advance an unexpected server phase, access provider secrets, or publish content.

### Application server

The server creates parent-scoped learner/session IDs, verifies session ownership and expected phase, moderates input, routes inference, validates structured responses, evaluates transfer evidence, recomputes BKT, and stores minimal events. Unknown event/object/result combinations are rejected.

### Live inference

The server calls the authenticated Runloop inference tunnel first. On the current CPU-only 32 GB profile it uses Qwen3-VL 4B Q4, faster-whisper small.en int8, Kokoro 82M, deterministic moderation, controlled concurrency, and lazy speech loading. OpenAI is an optional fallback; curated quest moves are the final fallback. No provider is allowed to write mastery or quest state.

### Evolution Forge

Forge input is a human request or aggregate gap, never a raw child artifact. An authenticated reviewer starts a Runloop execution in an existing sponsor devbox or a reproducible blueprint. The execution runs fixed tests and build gates; Axon records lifecycle events. A status retrieval—not the candidate generator—determines pass/fail. A passing candidate becomes reviewable, not publishable.

## Content growth

### Stage 1 — Lost Brain Signal

Finish the eye/skin/memory branches, add synthetic messy-diagram fixtures, calibrate confirmation thresholds, and validate the complete fallback path on a Chromebook/tablet. Source every factual claim and label animated signals as explanatory models.

### Stage 2 — Inside the Body

Use the existing owner-approved heart, lungs, kidneys, digestion, pancreas, and skin specimens to build oxygen delivery, filtering, energy, feedback, and coordination quests. Keep clinical conditions out unless an educator explicitly approves their necessity and framing. Each quest needs original copy, an immutable source manifest, misconceptions, five-level hints, deterministic fallback, transfer task, accessibility alternative, and rollback version.

### Stage 3 — Child-chosen biology

Map controlled interests—movement, senses, food/energy, breathing, growth, sleep/memory—to a reviewed concept graph. Generation may assemble private drafts only from approved templates, vocabulary, assets, and sources. Unknown requests become an adult-review proposal; they do not trigger improvised live lessons.

## Quality gates

Engineering gates cover schemas, state transitions, ownership, forged evidence, idempotence, BKT/forgetting, redaction, retention, tool authorization, canvas/model failure, browser flows, keyboard/screen-reader paths, model provenance, typecheck, tests, and production build. A no-key build must remain fully completable.

Tutoring gates separately score factual grounding, diagnostic questioning, ambiguity handling, hint escalation, misconception repair, excessive help, transfer quality, metacognition, age language, multimodal consistency, and uncertainty. Any critical safety/factual error, unlicensed asset, unknown tool, holdout regression, confident ambiguous grading, or premature answer dump blocks release.

The golden set includes partial/mirrored/mislabeled diagrams, speech self-correction and noise, speech-drawing contradictions, prompt injection drawn on the canvas, off-topic play, and device/motor variation. ASR alone never determines conceptual mastery.

## Privacy and governance

Raw audio is streamed and discarded; transient raster/unsaved canvas is session-only with cleanup; full transcripts are not stored in the default path; structured mastery/events persist under the parent account; portfolio artifacts require an explicit save. No child content is used for model training or sent to Forge. Parent export/correction/deletion and child assent/withdrawal must be verified before research recruitment.

Every shared quest, model/prompt policy, source manifest, code change, deployment, and study protocol requires human authorization. Agents cannot modify their fixed holdouts, secrets, production database, migrations, publication state, or safety gates.

## Delivery sequence from here

1. **Provision and attest inference:** build the Runloop image, lock hashes/revisions, expose the authenticated tunnel, and run synthetic latency/safety fixtures.
2. **Harden the vertical slice:** complete integration/browser/accessibility tests, validate deletion and retention jobs, and manually test child operation on representative hardware.
3. **Demonstrate both loops:** child pathway from prediction through transfer, then a separate aggregate-gap candidate whose real Runloop logs become a human-reviewable report.
4. **Supervised usability:** adult dogfood, then 5–8 parent-child pairs for comprehension and operation—not efficacy claims.
5. **Formative and controlled pilots:** proceed only after institutional/privacy review, educator approval, parent permission, and child assent; measure transfer and delayed recall ahead of engagement.
6. **Expand the biology world:** ship one system quest at a time behind versioned feature flags with canary/rollback and a complete provenance record.

