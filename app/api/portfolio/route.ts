import { NextResponse } from "next/server";
import { z } from "zod";
import { bindings } from "@/lib/server/bindings";
import { getDatabase, parentActor } from "@/lib/server/database";

const artifactSchema = z.object({ learnerId: z.string().max(80), questVersion: z.literal("1.0.0"), title: z.string().min(1).max(120), svg: z.string().min(1).max(2_000_000), consent: z.literal(true) });

export async function POST(request: Request) {
  const parsed = artifactSchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: "Explicitly selected artifact required" }, { status: 400 });
  const bucket = bindings().FILES;
  const database = await getDatabase();
  if (!bucket || !database) return NextResponse.json({ error: "Portfolio storage is unavailable" }, { status: 503 });
  const parentId = parentActor(request);
  if (!parentId) return NextResponse.json({ error: "Parent session required" }, { status: 401 });
  const learner = await database.prepare("SELECT id FROM learners WHERE id = ? AND parent_id = ? LIMIT 1").bind(parsed.data.learnerId, parentId).first();
  if (!learner) return NextResponse.json({ error: "Learner not found" }, { status: 404 });
  const id = crypto.randomUUID();
  const objectKey = `portfolio/${parentId}/${parsed.data.learnerId}/${id}.svg`;
  await bucket.put(objectKey, parsed.data.svg, { httpMetadata: { contentType: "image/svg+xml" }, customMetadata: { questVersion: parsed.data.questVersion, selectedByParent: "true" } });
  await database.prepare("INSERT INTO portfolio_artifacts (id, parent_id, learner_id, quest_version, object_key, title, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)").bind(id, parentId, parsed.data.learnerId, parsed.data.questVersion, objectKey, parsed.data.title, new Date().toISOString()).run();
  return NextResponse.json({ id, saved: true }, { status: 201 });
}
