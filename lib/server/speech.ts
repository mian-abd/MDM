import { readSecret } from "@/lib/server/bindings";
import { runloopSpeak } from "@/lib/server/inference";

export const DEFAULT_NORI_VOICE_ID = "s3TPKV1kjDlVtZbl4Ksh";

export type SpeechResult = {
  audio: ArrayBuffer;
  contentType: string;
  provider: "elevenlabs" | "runloop";
};

function positiveTimeout(value: string | undefined, fallback: number) {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? Math.min(parsed, 30_000) : fallback;
}

async function elevenLabsSpeak(text: string): Promise<SpeechResult | null> {
  const apiKey = readSecret("ELEVENLABS_API_KEY");
  if (!apiKey) return null;

  const voiceId = readSecret("ELEVENLABS_VOICE_ID") || DEFAULT_NORI_VOICE_ID;
  const modelId = readSecret("ELEVENLABS_MODEL_ID") || "eleven_flash_v2_5";
  const controller = new AbortController();
  const timeout = setTimeout(
    () => controller.abort(),
    positiveTimeout(readSecret("ELEVENLABS_TIMEOUT_MS"), 12_000),
  );

  try {
    const response = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}?output_format=mp3_44100_128`,
      {
        method: "POST",
        headers: {
          accept: "audio/mpeg",
          "content-type": "application/json",
          "xi-api-key": apiKey,
        },
        body: JSON.stringify({
          text,
          model_id: modelId,
          voice_settings: {
            stability: 0.58,
            similarity_boost: 0.78,
            style: 0.18,
            use_speaker_boost: true,
          },
        }),
        signal: controller.signal,
      },
    );

    if (!response.ok || !response.headers.get("content-type")?.startsWith("audio/")) return null;
    return {
      audio: await response.arrayBuffer(),
      contentType: response.headers.get("content-type") || "audio/mpeg",
      provider: "elevenlabs",
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Generates child-facing narration without exposing provider credentials to the
 * browser. ElevenLabs is preferred; the Runloop-hosted Kokoro service remains
 * the privacy-preserving server fallback. The UI provides its own browser voice
 * when neither server provider is available.
 */
export async function synthesizeSpeech(text: string, audienceMode: "child_safe" | "adult_demo" = "child_safe"): Promise<SpeechResult | null> {
  const normalized = text.replace(/\s+/g, " ").trim();
  if (!normalized) return null;

  if (audienceMode === "adult_demo") {
    const elevenLabs = await elevenLabsSpeak(normalized);
    if (elevenLabs) return elevenLabs;
  }

  const runloop = await runloopSpeak(normalized);
  return runloop ? { audio: runloop, contentType: "audio/wav", provider: "runloop" } : null;
}
