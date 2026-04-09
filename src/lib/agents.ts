export const AGENT_OPTIONS = [
  { graphId: "standard_agent", label: "Agent" },
  { graphId: "deep_agent", label: "Deep Agent" },
] as const;

export const DEFAULT_GRAPH_ID = "deep_agent";

export type GraphId = (typeof AGENT_OPTIONS)[number]["graphId"];

export function getAgentLabel(graphId: string): string {
  return (
    AGENT_OPTIONS.find((option) => option.graphId === graphId)?.label ?? graphId
  );
}
