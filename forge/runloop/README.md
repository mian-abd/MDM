# Evolution Forge

This folder defines the reproducible Evolution Forge boundary. Live child inference is a separate, narrowly authenticated service defined in `services/inference`; it never receives forge inputs.

The application uses the official `@runloop/api-client` only when its API key, a blueprint or existing devbox, the explicit `ENABLE_REMOTE_FORGE=1` switch, and an authenticated user matching `FORGE_REVIEWER_ID` are present. Without them, the studio reports `blocked_configuration`; it does not invent a local pass or create a paid resource.

The production blueprint should be created from `blueprint.json`, with a signed repository revision mounted read-only at startup. Candidate work occurs on an isolated branch. The fixed benchmark set is mounted from a reviewer-controlled snapshot that the modifying agent cannot alter.

Every remote run starts as `running` and must emit:

- a candidate quest or code patch;
- immutable source and license records;
- schema, factual, pedagogy, safety, accessibility, cost, and regression results;
- a redacted timeline of commands, files, retries, failures, and cost;
- `publishable: false` until a separate reviewer action records approval.

Remote devboxes have no production database credentials and no raw child data. The default forge request uses 8 CPU cores, 32 GB RAM, 64 GB disk, and a one-hour maximum; a restricted network policy should be bound to the production blueprint. Axon records lifecycle events. The SDK currently provides Runloop and Axon primitives, not a Reflex run API, so this repository does not claim Reflex execution. Approval never merges, deploys, migrates, or publishes by itself.
