import { afterEach, describe, expect, it, vi } from "vitest";

const { runloopSpeak } = vi.hoisted(() => ({
  runloopSpeak: vi.fn(async () => new Uint8Array([1, 2, 3]).buffer),
}));

vi.mock("@/lib/server/bindings", () => ({
  readSecret: (name: string) => name === "ELEVENLABS_API_KEY" ? "test-only-key" : undefined,
}));

vi.mock("@/lib/server/inference", () => ({ runloopSpeak }));

import { synthesizeSpeech } from "@/lib/server/speech";

afterEach(() => {
  vi.restoreAllMocks();
  runloopSpeak.mockClear();
});

describe("speech provider policy", () => {
  it("never calls ElevenLabs for child-safe narration", async () => {
    const cloudFetch = vi.spyOn(globalThis, "fetch");
    const result = await synthesizeSpeech("Follow the signal.", "child_safe");

    expect(cloudFetch).not.toHaveBeenCalled();
    expect(runloopSpeak).toHaveBeenCalledOnce();
    expect(result?.provider).toBe("runloop");
  });

  it("uses ElevenLabs for adult-demo narration when available", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(new Uint8Array([4, 5]), { headers: { "content-type": "audio/mpeg" } }));
    const result = await synthesizeSpeech("Follow the signal.", "adult_demo");

    expect(result?.provider).toBe("elevenlabs");
    expect(runloopSpeak).not.toHaveBeenCalled();
  });
});
