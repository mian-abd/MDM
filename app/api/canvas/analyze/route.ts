import { NextResponse } from "next/server";
import { z } from "zod";
import { runloopCanvasObservation } from "@/lib/server/inference";

const canvasSchema = z.object({
  objectCount: z.number().int().min(0).max(500),
  labels: z.array(z.string().max(80)).max(40),
  relationships: z.array(z.string().max(80)).max(100),
  rasterDataUrl: z.string().max(3_000_000).refine((value) => /^data:image\/(?:png|jpeg|webp);base64,/.test(value), "Unsupported image payload").optional(),
});
const canvasAnalysisSchema = z.object({
  canvas: z.object({ objectCount: z.number().int().min(0).max(500), labels: z.array(z.string().max(80)).max(40), relationships: z.array(z.string().max(80)).max(100) }),
  hypotheses: z.array(z.object({ interpretation: z.string().max(300), confidence: z.number().min(0).max(1), evidence: z.array(z.string().max(160)).max(8) })).min(1).max(4),
  missingEvidence: z.array(z.string().max(160)).max(10),
  requiredConfirmation: z.boolean(),
});

export async function POST(request: Request) {
  const parsed = canvasSchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: "Invalid canvas observation" }, { status: 400 });
  const { objectCount, labels, relationships } = parsed.data;
  const runloop = await runloopCanvasObservation(parsed.data);
  const validatedRunloop = canvasAnalysisSchema.safeParse(runloop);
  if (validatedRunloop.success) return NextResponse.json({ ...validatedRunloop.data, mode: "runloop", retention: "transient-observation-only" });
  const hasDirection = relationships.length > 0;
  const hypotheses = [
    { interpretation: "The route begins at the sensory input and moves toward a control region.", confidence: hasDirection && labels.length > 1 ? 0.68 : 0.44, evidence: [`${objectCount} visible objects`, `${relationships.length} drawn connections`] },
    { interpretation: "The route begins at the control region and moves toward the hand.", confidence: hasDirection ? 0.32 : 0.41, evidence: ["Arrow direction may be unclear from scene semantics"] },
  ];
  return NextResponse.json({ canvas: { objectCount, labels, relationships }, hypotheses, missingEvidence: hasDirection ? [] : ["direction of the first connection"], requiredConfirmation: !hasDirection || Math.max(...hypotheses.map((item) => item.confidence)) < 0.75, mode: "heuristic-fallback", retention: "transient-observation-only" });
}
