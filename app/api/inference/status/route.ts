import { NextResponse } from "next/server";
import { runloopHealth } from "@/lib/server/inference";

export async function GET() {
  const health = await runloopHealth();
  return NextResponse.json({
    provider: "runloop-open-models",
    ...health,
    fallback: "audience-policy-dependent-then-deterministic",
  });
}
