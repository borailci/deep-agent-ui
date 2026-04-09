export const AGENT_OPTIONS = [
  {
    graphId: "standard_agent",
    label: "Standard Agent",
    description: "Fast baseline mode with file reads, repo structure, and RAG search only.",
  },
  {
    graphId: "deep_agent",
    label: "Deep Agent",
    description: "Advanced mode with planning, repo indexing, RAG search, and wiki workflows.",
  },
] as const;

export const DEFAULT_GRAPH_ID = "deep_agent";

export type GraphId = (typeof AGENT_OPTIONS)[number]["graphId"];

export function getAgentLabel(graphId: string): string {
  return (
    AGENT_OPTIONS.find((option) => option.graphId === graphId)?.label ?? graphId
  );
}
