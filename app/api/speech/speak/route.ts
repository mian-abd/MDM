import { NextResponse } from "next/server";
import { z } from "zod";
import { parentActor } from "@/lib/server/database";
import { runloopSpeak } from "@/lib/server/inference";

const requestSchema = z.object({ text: z.string().min(1).max(800) });

export async function POST(request: Request) {
  if (!parentActor(request)) return NextResponse.json({ error: "Parent session required" }, { status: 401 });
  const parsed = requestSchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: "Invalid speech request" }, { status: 400 });
  const audio = await runloopSpeak(parsed.data.text);
  if (!audio) return NextResponse.json({ error: "Runloop speech synthesis is unavailable" }, { status: 503 });
  return new Response(audio, { headers: { "content-type": "audio/wav", "cache-control": "no-store", "content-disposition": "inline" } });
}
