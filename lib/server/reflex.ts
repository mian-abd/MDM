import { readSecret } from "@/lib/server/bindings";

export type ForgeKind = "quest" | "model-config" | "ui-repair" | "code";

export type ReflexCandidateSpec = {
  id: string;
  kind: ForgeKind;
  baseCommit: string;
  aggregateEvidence: Record<string, string | number | boolean>;
  allowedFiles: string[];
  approvedSkills: string[];
  approvedSources: string[];
  requiredSuites: string[];
  requestedOutput: string;
  releaseTarget: string;
};

function candidatePrompt(spec: ReflexCandidateSpec) {
  return `Create a review-only MDM — The Living Atelier ${spec.kind} candidate in github.com/mian-abd/MDM.

Candidate ID: ${spec.id}
Exact base commit: ${spec.baseCommit}
Aggregate evidence only: ${JSON.stringify(spec.aggregateEvidence)}
Allowed files: ${spec.allowedFiles.join(", ")}
Approved skills: ${spec.approvedSkills.join(", ")}
Approved sources: ${spec.approvedSources.join(", ")}
Required suites: ${spec.requiredSuites.join(", ")}
Requested output: ${spec.requestedOutput}
Release target: ${spec.releaseTarget}

Use no child transcript, drawing, audio, name, or free-form disclosure. Do not alter evaluation fixtures, safety gates, secrets, migrations, or deployment authority. Work only on a named candidate branch. Run every required suite, produce provenance and a concise evaluation report, push the branch, and open a PR against main. The PR must remain unmerged and unpublished for human review. Do not add any agent as author or co-author.`;
}

export async function launchReflexCandidate(spec: ReflexCandidateSpec) {
  const apiKey = readSecret("REFLEX_API_KEY");
  if (!apiKey) return null;
  const baseUrl = readSecret("REFLEX_BASE_URL") ?? "https://reflex.runloop.ai";
  const organizationId = readSecret("REFLEX_ORGANIZATION_ID");
  const { configureReflex, createAgent } = await import("@runloop/reflex-client");
  configureReflex({ baseUrl, apiKey, organizationId: organizationId || undefined });
  const response = await createAgent({
    name: `MDM ${spec.kind}: ${spec.id.slice(0, 8)}`,
    agentType: readSecret("REFLEX_AGENT_TYPE") ?? "codex",
    prompt: candidatePrompt(spec),
    personaId: readSecret("REFLEX_PERSONA_ID") || undefined,
    model: readSecret("REFLEX_MODEL") || undefined,
    blueprintId: readSecret("REFLEX_BLUEPRINT_ID") || undefined,
    repoSlug: "mian-abd/MDM",
    repoBranch: spec.baseCommit,
  });
  return { agentId: response.data.id, streamId: response.data.streamId, devboxId: response.data.devboxId, status: response.data.status };
}

export async function getReflexCandidate(agentId: string) {
  const apiKey = readSecret("REFLEX_API_KEY");
  if (!apiKey) return null;
  const { configureReflex, getAgent } = await import("@runloop/reflex-client");
  configureReflex({ baseUrl: readSecret("REFLEX_BASE_URL") ?? "https://reflex.runloop.ai", apiKey, organizationId: readSecret("REFLEX_ORGANIZATION_ID") || undefined });
  const response = await getAgent(agentId);
  return response.data;
}
