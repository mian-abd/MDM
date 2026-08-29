import { NextResponse } from "next/server";
import { runloopHealth } from "@/lib/server/inference";

export async function GET() {
  const health = await runloopHealth();
  return NextResponse.json({
    provider: "runloop-open-models",
    configured: health.configured,
    ready: health.ready,
    profile: health.profile,
    models: "models" in health ? health.models : [],
    truthfulness: "Configured, downloaded, loaded, warmed, and healthy are reported separately by the Runloop manifest.",
  });
}
