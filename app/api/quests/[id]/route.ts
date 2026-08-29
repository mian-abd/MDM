import { NextResponse } from "next/server";
import { lostBrainSignalQuest } from "@/lib/content/lost-brain-signal";
import { questPackSchema } from "@/lib/content/types";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const version = new URL(request.url).searchParams.get("version") ?? lostBrainSignalQuest.version;
  if (id !== lostBrainSignalQuest.id || version !== lostBrainSignalQuest.version) return NextResponse.json({ error: "Published quest version not found" }, { status: 404 });
  return NextResponse.json(questPackSchema.parse(lostBrainSignalQuest), { headers: { "cache-control": "public, max-age=300, immutable", etag: `"${id}-${version}"` } });
}
