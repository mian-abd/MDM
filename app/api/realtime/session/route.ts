import { NextResponse } from "next/server";
import { readSecret } from "@/lib/server/bindings";

export async function POST() {
  const apiKey = readSecret("OPENAI_API_KEY");
  const model = readSecret("OPENAI_REALTIME_MODEL");
  if (!apiKey || !model) {
    return NextResponse.json({ enabled: false, mode: "browser-turn-taking", reason: "Realtime provider is not configured. Typed and browser speech paths remain available." });
  }
  const response = await fetch("https://api.openai.com/v1/realtime/client_secrets", {
    method: "POST",
    headers: { authorization: `Bearer ${apiKey}`, "content-type": "application/json" },
    body: JSON.stringify({ session: { type: "realtime", model, instructions: "Ages 8–11 STEM tutor. Use explicit turn-taking, short responses, and no medical advice." } }),
  });
  if (!response.ok) return NextResponse.json({ enabled: false, mode: "browser-turn-taking", reason: "Realtime provider unavailable; deterministic fallback active." });
  const secret = (await response.json()) as { value?: string; expires_at?: number };
  return NextResponse.json({ enabled: true, clientSecret: secret.value, expiresAt: secret.expires_at, retention: "raw-audio-not-stored" });
}
