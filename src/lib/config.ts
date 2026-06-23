export interface StandaloneConfig {
  deploymentUrl: string;
  assistantId: string;
  langsmithApiKey?: string;
}

const CONFIG_KEY = "deep-agent-config";

export function getConfig(): StandaloneConfig | null {
  if (typeof window === "undefined") return null;

  const stored = localStorage.getItem(CONFIG_KEY);
  if (!stored) return null;

  try {
    const config: StandaloneConfig = JSON.parse(stored);
    // [2026-06-11] Why: graphs were renamed agent -> deep_agent/standard_agent in langgraph.json;
    // stale localStorage configs still send "agent" and get HTTP 404. Changed: migrate legacy id.
    if (config.assistantId === "agent") {
      config.assistantId = "deep_agent";
      saveConfig(config);
    }
    return config;
  } catch {
    return null;
  }
}

export function saveConfig(config: StandaloneConfig): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(CONFIG_KEY, JSON.stringify(config));
}
