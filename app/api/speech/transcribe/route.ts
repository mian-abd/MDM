import { NextResponse } from "next/server";
import { parentActor } from "@/lib/server/database";
import { runloopTranscribe } from "@/lib/server/inference";

export async function POST(request: Request) {
  if (!parentActor(request)) return NextResponse.json({ error: "Parent session required" }, { status: 401 });
  const form = await request.formData();
  const audio = form.get("audio");
  if (!(audio instanceof File) || audio.size === 0 || audio.size > 8_000_000) return NextResponse.json({ error: "Invalid audio turn" }, { status: 400 });
  if (!audio.type.startsWith("audio/")) return NextResponse.json({ error: "Unsupported audio type" }, { status: 415 });
  const transcript = await runloopTranscribe(audio, audio.name || "turn.webm");
  if (!transcript) return NextResponse.json({ error: "Runloop speech recognition is unavailable" }, { status: 503 });
  return NextResponse.json({ ...transcript, retention: "raw-audio-not-stored" }, { headers: { "cache-control": "no-store" } });
}
