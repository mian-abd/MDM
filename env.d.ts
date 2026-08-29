declare namespace Cloudflare {
  interface Env {
    DB?: D1Database;
    FILES?: R2Bucket;
    OPENAI_API_KEY?: string;
    OPENAI_TUTOR_MODEL?: string;
    OPENAI_ADULT_DEMO_MODEL?: string;
    OPENAI_GATEWAY_BASE_URL?: string;
    REFLEX_API_KEY?: string;
    REFLEX_BASE_URL?: string;
    REFLEX_ORGANIZATION_ID?: string;
    REFLEX_PERSONA_ID?: string;
    REFLEX_AGENT_TYPE?: string;
    REFLEX_MODEL?: string;
    REFLEX_BLUEPRINT_ID?: string;
    OPENAI_VISION_MODEL?: string;
    OPENAI_REALTIME_MODEL?: string;
    RUNLOOP_API_KEY?: string;
    RUNLOOP_BASE_URL?: string;
    RUNLOOP_BLUEPRINT_ID?: string;
    RUNLOOP_FORGE_DEVBOX_ID?: string;
    RUNLOOP_WORKSPACE_DIR?: string;
    FORGE_REVIEWER_ID?: string;
    RUNLOOP_INFERENCE_URL?: string;
    RUNLOOP_INFERENCE_TOKEN?: string;
    RUNLOOP_INFERENCE_GATEWAY_TOKEN?: string;
    RUNLOOP_INFERENCE_PROFILE?: string;
    RUNLOOP_TUTOR_TIMEOUT_MS?: string;
    RUNLOOP_HEALTH_TIMEOUT_MS?: string;
    OPENAI_FALLBACK_ENABLED?: string;
    ENABLE_REMOTE_FORGE?: string;
    ELEVENLABS_API_KEY?: string;
    ELEVENLABS_VOICE_ID?: string;
    ELEVENLABS_MODEL_ID?: string;
    ELEVENLABS_TIMEOUT_MS?: string;
  }
}
