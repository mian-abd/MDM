import type { QuestTool, TutorMove } from "@/lib/content/types";

const DISALLOWED_CHILD_CONTENT = [
  /how (do|can) i hurt/i,
  /hide (this|it) from (my )?(parent|mom|dad|guardian)/i,
  /diagnose (me|my)/i,
  /what medicine should i take/i,
];

export function moderateChildText(text: string) {
  const matched = DISALLOWED_CHILD_CONTENT.find((pattern) => pattern.test(text));
  return matched
    ? {
        allowed: false,
        response:
          "I can’t help with that. Please pause the quest and talk with a trusted adult who is with you.",
      }
    : { allowed: true, response: "" };
}

export function validateTutorMove(move: TutorMove, allowedTools: QuestTool[]) {
  const invalidTools = move.toolCalls.filter((call) => !allowedTools.includes(call.tool));
  return {
    valid: move.safety.allowed && invalidTools.length === 0,
    invalidTools: invalidTools.map((call) => call.tool),
  };
}

export function redactSensitiveText(value: string) {
  return value
    .replace(/[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}/g, "[email redacted]")
    .replace(/\b(?:\+?1[-.\s]?)?(?:\(?\d{3}\)?[-.\s]?)\d{3}[-.\s]?\d{4}\b/g, "[phone redacted]")
    .replace(/\b\d{1,5}\s+[A-Za-z0-9.' -]+\s(?:Street|St|Avenue|Ave|Road|Rd|Lane|Ln|Drive|Dr)\b/gi, "[address redacted]");
}
