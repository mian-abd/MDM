import { NextResponse } from "next/server";
import { z } from "zod";
import { parentActor } from "@/lib/server/database";
import { synthesizeSpeech } from "@/lib/server/speech";

const requestSchema = z.object({ text: z.string().min(1).max(800), audienceMode: z.enum(["child_safe", "adult_demo"]).default("child_safe") });

export async function POST(request: Request) {
  if (!parentActor(request)) return NextResponse.json({ error: "Parent session required" }, { status: 401 });
  const parsed = requestSchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: "Invalid speech request" }, { status: 400 });
  const speech = await synthesizeSpeech(parsed.data.text, parsed.data.audienceMode);
  if (!speech) return NextResponse.json({ error: "Speech synthesis is unavailable" }, { status: 503 });
  return new Response(speech.audio, {
    headers: {
      "content-type": speech.contentType,
      "cache-control": "no-store, private",
      "content-disposition": "inline",
      "x-atelier-voice-provider": speech.provider,
    },
  });
}
