import { z } from "zod";
import { tutorMoveSchema, tutorObservationSchema, type TutorMove } from "@/lib/content/types";
import type { QuestPhase } from "@/lib/learning/quest-machine";
import { readSecret } from "@/lib/server/bindings";

export type InferenceMode = "runloop" | "hosted" | "deterministic";

export type InferenceDecision = {
  mode: InferenceMode;
  move: TutorMove | null;
  latencyMs: number;
  fallbackReason?: string;
};

function timeoutMs(name: "RUNLOOP_TUTOR_TIMEOUT_MS" | "RUNLOOP_HEALTH_TIMEOUT_MS", fallback: number) {
  const parsed = Number(readSecret(name));
  return Number.isFinite(parsed) && parsed > 0 ? Math.min(parsed, 30_000) : fallback;
}

async function timedFetch(url: string, init: RequestInit, limitMs: number) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), limitMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

export async function runloopHealth() {
  const baseUrl = readSecret("RUNLOOP_INFERENCE_URL")?.replace(/\/$/, "");
  const token = readSecret("RUNLOOP_INFERENCE_TOKEN");
  const gatewayToken = readSecret("RUNLOOP_INFERENCE_GATEWAY_TOKEN");
  if (!baseUrl || !token || !gatewayToken) return { configured: false, ready: false, profile: null };
  try {
    const response = await timedFetch(
      `${baseUrl}/ready`,
      { headers: { authorization: `Bearer ${token}`, "x-atelier-gateway-token": gatewayToken, accept: "application/json" } },
      timeoutMs("RUNLOOP_HEALTH_TIMEOUT_MS", 1000),
    );
    if (!response.ok) return { configured: true, ready: false, profile: null };
    const payload = (await response.json()) as { profile?: string; models?: unknown[] };
    return { configured: true, ready: true, profile: payload.profile ?? "auto", models: payload.models ?? [] };
  } catch {
    return { configured: true, ready: false, profile: null };
  }
}

export async function runloopTutorMove(phase: QuestPhase, observation: unknown): Promise<InferenceDecision> {
  const started = Date.now();
  const baseUrl = readSecret("RUNLOOP_INFERENCE_URL")?.replace(/\/$/, "");
  const token = readSecret("RUNLOOP_INFERENCE_TOKEN");
  const gatewayToken = readSecret("RUNLOOP_INFERENCE_GATEWAY_TOKEN");
  if (!baseUrl || !token || !gatewayToken) return { mode: "runloop", move: null, latencyMs: 0, fallbackReason: "not-configured" };
  const parsedObservation = tutorObservationSchema.safeParse(observation);
  if (!parsedObservation.success) return { mode: "runloop", move: null, latencyMs: Date.now() - started, fallbackReason: "invalid-observation" };
  try {
    const response = await timedFetch(
      `${baseUrl}/v1/tutor-decide`,
      {
        method: "POST",
        headers: { authorization: `Bearer ${token}`, "x-atelier-gateway-token": gatewayToken, "content-type": "application/json" },
        body: JSON.stringify({ phase, observation: parsedObservation.data }),
      },
      timeoutMs("RUNLOOP_TUTOR_TIMEOUT_MS", 8000),
    );
    if (!response.ok) return { mode: "runloop", move: null, latencyMs: Date.now() - started, fallbackReason: `http-${response.status}` };
    const parsed = tutorMoveSchema.safeParse(await response.json());
    return parsed.success
      ? { mode: "runloop", move: parsed.data, latencyMs: Date.now() - started }
      : { mode: "runloop", move: null, latencyMs: Date.now() - started, fallbackReason: "invalid-response" };
  } catch (error) {
    return { mode: "runloop", move: null, latencyMs: Date.now() - started, fallbackReason: error instanceof Error && error.name === "AbortError" ? "timeout" : "unavailable" };
  }
}

export async function runloopCanvasObservation(canvas: unknown) {
  const baseUrl = readSecret("RUNLOOP_INFERENCE_URL")?.replace(/\/$/, "");
  const token = readSecret("RUNLOOP_INFERENCE_TOKEN");
  const gatewayToken = readSecret("RUNLOOP_INFERENCE_GATEWAY_TOKEN");
  if (!baseUrl || !token || !gatewayToken) return null;
  try {
    const response = await timedFetch(
      `${baseUrl}/v1/canvas-observe`,
      {
        method: "POST",
        headers: { authorization: `Bearer ${token}`, "x-atelier-gateway-token": gatewayToken, "content-type": "application/json" },
        body: JSON.stringify(canvas),
      },
      timeoutMs("RUNLOOP_TUTOR_TIMEOUT_MS", 8000),
    );
    if (!response.ok) return null;
    return await response.json();
  } catch {
    return null;
  }
}

const transcriptSchema = z.object({ text: z.string().max(4000), language: z.string().max(30).optional(), confidence: z.number().min(0).max(1).optional() });

export async function runloopTranscribe(audio: Blob, filename: string) {
  const baseUrl = readSecret("RUNLOOP_INFERENCE_URL")?.replace(/\/$/, "");
  const token = readSecret("RUNLOOP_INFERENCE_TOKEN");
  const gatewayToken = readSecret("RUNLOOP_INFERENCE_GATEWAY_TOKEN");
  if (!baseUrl || !token || !gatewayToken) return null;
  const form = new FormData();
  form.append("audio", audio, filename);
  try {
    const response = await timedFetch(`${baseUrl}/v1/transcribe`, {
      method: "POST",
      headers: { authorization: `Bearer ${token}`, "x-atelier-gateway-token": gatewayToken },
      body: form,
    }, 30_000);
    if (!response.ok) return null;
    const parsed = transcriptSchema.safeParse(await response.json());
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export async function runloopSpeak(text: string) {
  const baseUrl = readSecret("RUNLOOP_INFERENCE_URL")?.replace(/\/$/, "");
  const token = readSecret("RUNLOOP_INFERENCE_TOKEN");
  const gatewayToken = readSecret("RUNLOOP_INFERENCE_GATEWAY_TOKEN");
  if (!baseUrl || !token || !gatewayToken) return null;
  try {
    const response = await timedFetch(`${baseUrl}/v1/speak`, {
      method: "POST",
      headers: { authorization: `Bearer ${token}`, "x-atelier-gateway-token": gatewayToken, "content-type": "application/json" },
      body: JSON.stringify({ text }),
    }, 30_000);
    if (!response.ok || !response.headers.get("content-type")?.startsWith("audio/")) return null;
    return await response.arrayBuffer();
  } catch {
    return null;
  }
}

const moderationSchema = z.object({
  allowed: z.boolean(),
  severity: z.enum(["none", "low", "medium", "high"]).catch("none"),
  categories: z.array(z.string()).default([]),
  model: z.string().optional(),
});

export async function runloopModerate(text: string) {
  const baseUrl = readSecret("RUNLOOP_INFERENCE_URL")?.replace(/\/$/, "");
  const token = readSecret("RUNLOOP_INFERENCE_TOKEN");
  const gatewayToken = readSecret("RUNLOOP_INFERENCE_GATEWAY_TOKEN");
  if (!baseUrl || !token || !gatewayToken) return null;
  try {
    const response = await timedFetch(`${baseUrl}/v1/moderate`, {
      method: "POST",
      headers: { authorization: `Bearer ${token}`, "x-atelier-gateway-token": gatewayToken, "content-type": "application/json" },
      body: JSON.stringify({ text }),
    }, timeoutMs("RUNLOOP_TUTOR_TIMEOUT_MS", 8000));
    if (!response.ok) return null;
    const parsed = moderationSchema.safeParse(await response.json());
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}
