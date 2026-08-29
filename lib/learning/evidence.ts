import { z } from "zod";

export const signalTransferEvidenceSchema = z.object({
  type: z.literal("signal-transfer"),
  sender: z.string().max(80),
  pathway: z.string().max(80),
  receiver: z.string().max(80),
  hintsUsed: z.number().int().min(0).max(5),
});

export type SignalTransferEvidence = z.infer<typeof signalTransferEvidenceSchema>;

export function evaluateSignalTransfer(evidence: SignalTransferEvidence) {
  const correct = evidence.sender === "wheel-sensor" && evidence.pathway === "wire" && evidence.receiver === "computer-motor";
  const quality = correct && evidence.hintsUsed < 3 ? "strong" : correct ? "partial" : "insufficient";
  return { correct, quality } as const;
}
