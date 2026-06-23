"use client";

import React, { useState, useEffect, useCallback, Suspense } from "react";
import { useQueryState } from "nuqs";
import { getConfig, saveConfig, StandaloneConfig } from "@/lib/config";
import { ConfigDialog } from "@/app/components/ConfigDialog";
import { Button } from "@/components/ui/button";
import { Assistant } from "@langchain/langgraph-sdk";
import { ClientProvider, useClient } from "@/providers/ClientProvider";
import { Settings, MessagesSquare, SquarePen, Swords } from "lucide-react";
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@/components/ui/select";
import { ThreadList } from "@/app/components/ThreadList";
import { ChatProvider } from "@/providers/ChatProvider";
import { ChatInterface } from "@/app/components/ChatInterface";
import { WelcomeScreen } from "@/app/components/WelcomeScreen";
import { BattleMode } from "@/app/components/BattleMode";
import { WikiclawLogo } from "@/app/components/WikiclawLogo";

// Agent architectures served by the unified langgraph.json. The `id` must
// match a key in the backend's "graphs" map exactly.
// [2026-06-08] Why: dropdown only needs the names. Changed: dropped per-item descriptions.
const AGENT_OPTIONS: { id: string; label: string }[] = [
  { id: "deep_agent", label: "Deep Agent" },
  { id: "standard_agent", label: "Standard Agent" },
];

// [2026-06-09] Why: let the user pick the underlying LLM profile per run. The id is
// sent to the backend as config.configurable.model_profile. Changed: added model options.
const MODEL_OPTIONS: { id: string; label: string }[] = [
  { id: "gemini", label: "Gemini" },
  { id: "qwen3-coder", label: "Qwen3 Coder" },
];

interface HomePageInnerProps {
  config: StandaloneConfig;
  configDialogOpen: boolean;
  setConfigDialogOpen: (open: boolean) => void;
  handleSaveConfig: (config: StandaloneConfig) => void;
}

function HomePageInner({
  config,
  configDialogOpen,
  setConfigDialogOpen,
  handleSaveConfig,
}: HomePageInnerProps) {
  const client = useClient();
  const [threadId, setThreadId] = useQueryState("threadId");
  const [sidebar, setSidebar] = useQueryState("sidebar");
  // [2026-06-09] Why: LLM profile selection shared with useChat via URL. Changed: added model state.
  const [modelProfile, setModelProfile] = useQueryState("model");

  const [mutateThreads, setMutateThreads] = useState<(() => void) | null>(null);
  const [interruptCount, setInterruptCount] = useState(0);
  const [assistant, setAssistant] = useState<Assistant | null>(null);
  // [2026-06-08] Why: LMArena-style battle mode toggle. Changed: added battle state.
  const [battle, setBattle] = useState(false);

  // activeAgentId is the currently selected LangGraph graph id (e.g.
  // "deep_agent" or "standard_agent"). It falls back to whatever the
  // ConfigDialog saved, so existing deployments pointing at a single
  // assistant UUID keep working.
  const [activeAgentId, setActiveAgentId] = useState<string>(
    config.assistantId
  );

  // Whenever the config changes (new assistantId saved), reset the selector.
  useEffect(() => {
    setActiveAgentId(config.assistantId);
  }, [config.assistantId]);

  // [2026-06-09] Why: header showed the config-default agent instead of the agent
  // the active thread actually ran with (e.g. a deep_agent thread labelled "Standard
  // Agent"). Changed: sync the locked selector to the active thread's stored graph_id.
  useEffect(() => {
    if (!threadId) return;
    let cancelled = false;
    client.threads
      .get(threadId)
      .then((thread) => {
        const graphId = (thread.metadata as Record<string, unknown> | undefined)
          ?.graph_id;
        if (!cancelled && typeof graphId === "string" && graphId) {
          setActiveAgentId(graphId);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [threadId, client]);

  const fetchAssistant = useCallback(async () => {
    const isUUID =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        activeAgentId
      );

    if (isUUID) {
      try {
        const data = await client.assistants.get(activeAgentId);
        setAssistant(data);
      } catch (error) {
        console.error("Failed to fetch assistant:", error);
        setAssistant({
          assistant_id: activeAgentId,
          graph_id: activeAgentId,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          config: {},
          metadata: {},
          version: 1,
          name: "Assistant",
          context: {},
        });
      }
    } else {
      try {
        // List assistants for this graph and pick the system default.
        const assistants = await client.assistants.search({
          graphId: activeAgentId,
          limit: 100,
        });
        const defaultAssistant = assistants.find(
          (assistant) => assistant.metadata?.["created_by"] === "system"
        );
        if (defaultAssistant === undefined) {
          throw new Error("No default assistant found");
        }
        setAssistant(defaultAssistant);
      } catch (error) {
        console.error(
          "Failed to find default assistant from graph_id: falling back to synthetic assistant",
          error
        );
        setAssistant({
          assistant_id: activeAgentId,
          graph_id: activeAgentId,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          config: {},
          metadata: {},
          version: 1,
          name: activeAgentId,
          context: {},
        });
      }
    }
  }, [client, activeAgentId]);

  useEffect(() => {
    fetchAssistant();
  }, [fetchAssistant]);

  // The selector should only apply at the start of a thread — once a thread
  // exists, switching agents mid-conversation would cross-contaminate state.
  const isThreadActive = Boolean(threadId);

  return (
    <>
      <ConfigDialog
        open={configDialogOpen}
        onOpenChange={setConfigDialogOpen}
        onSave={handleSaveConfig}
        initialConfig={config}
      />
      <div className="relative flex h-screen flex-col">
        {/* [2026-06-08] Why: background read near-black; must be purple-blue and seam-free. Changed: one fixed purple/blue mesh behind everything. */}
        <div className="pointer-events-none fixed inset-0 -z-10 bg-[radial-gradient(45%_40%_at_12%_-5%,rgba(124,58,237,0.28),transparent_60%),radial-gradient(45%_40%_at_88%_5%,rgba(56,130,246,0.24),transparent_62%),radial-gradient(70%_60%_at_50%_110%,rgba(99,102,241,0.20),transparent_70%)]" />
        <header className="relative flex h-16 items-center justify-between border-b border-border px-6">
          <div className="flex items-center gap-4">
            {/* [2026-06-08] Why: Wikiclaw rebrand. Changed: logo + name. */}
            <div className="flex items-center gap-2">
              <WikiclawLogo
                size={28}
                className="text-primary"
              />
              <h1 className="text-xl font-semibold">Wikiclaw</h1>
            </div>
            {!battle && !sidebar && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSidebar("1")}
                className="rounded-md border border-border bg-card p-3 text-foreground hover:bg-accent"
              >
                <MessagesSquare className="mr-2 h-4 w-4" />
                Threads
                {interruptCount > 0 && (
                  <span className="ml-2 inline-flex min-h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] text-destructive-foreground">
                    {interruptCount}
                  </span>
                )}
              </Button>
            )}
          </div>
          <div className="flex items-center gap-2">
            {!battle && (
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-muted-foreground">
                  Agent type
                </span>
                <Select
                  value={activeAgentId}
                  onValueChange={(next) => {
                    if (!isThreadActive) setActiveAgentId(next);
                  }}
                  disabled={isThreadActive}
                >
                  {/* [2026-06-08] Why: two-line item spilled out of the trigger frame. Changed: show single-line label only. */}
                  <SelectTrigger className="h-9 w-[240px]">
                    <span className="truncate text-left">
                      {AGENT_OPTIONS.find((o) => o.id === activeAgentId)
                        ?.label ?? activeAgentId}
                    </span>
                  </SelectTrigger>
                  <SelectContent>
                    {AGENT_OPTIONS.map((opt) => (
                      <SelectItem key={opt.id} value={opt.id}>
                        <span className="font-medium">{opt.label}</span>
                      </SelectItem>
                    ))}
                    {/* Preserve whatever was configured (e.g. a UUID) so power
                        users can still point at a custom assistant. */}
                    {!AGENT_OPTIONS.some((o) => o.id === activeAgentId) && (
                      <SelectItem value={activeAgentId}>
                        {activeAgentId}
                      </SelectItem>
                    )}
                  </SelectContent>
                </Select>
                {/* [2026-06-09] Why: pick the underlying LLM profile. Changed: added model selector, locked once a thread starts. */}
                <span className="text-sm font-medium text-muted-foreground">
                  Model
                </span>
                <Select
                  value={modelProfile ?? "gemini"}
                  onValueChange={(next) => {
                    if (!isThreadActive) setModelProfile(next);
                  }}
                  disabled={isThreadActive}
                >
                  <SelectTrigger className="h-9 w-[160px]">
                    <span className="truncate text-left">
                      {MODEL_OPTIONS.find((o) => o.id === (modelProfile ?? "gemini"))
                        ?.label ?? (modelProfile ?? "gemini")}
                    </span>
                  </SelectTrigger>
                  <SelectContent>
                    {MODEL_OPTIONS.map((opt) => (
                      <SelectItem key={opt.id} value={opt.id}>
                        <span className="font-medium">{opt.label}</span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {isThreadActive && (
                  <span className="text-xs text-muted-foreground">
                    (locked — start a new thread to switch)
                  </span>
                )}
              </div>
            )}
            {/* [2026-06-08] Why: toggle LMArena-style battle mode. Changed: added Battle button. */}
            <Button
              variant={battle ? "default" : "outline"}
              size="sm"
              onClick={() => setBattle((b) => !b)}
            >
              <Swords className="mr-2 h-4 w-4" />
              {battle ? "Exit Battle" : "Battle"}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setConfigDialogOpen(true)}
            >
              <Settings className="mr-2 h-4 w-4" />
              Settings
            </Button>
            {!battle && (
              <Button
                size="sm"
                onClick={() => setThreadId(null)}
                disabled={!threadId}
              >
                <SquarePen className="mr-2 h-4 w-4" />
                New Thread
              </Button>
            )}
          </div>
        </header>

        <div className="flex-1 overflow-hidden">
          {battle ? (
            <BattleMode />
          ) : (
          <ResizablePanelGroup
            direction="horizontal"
            autoSaveId="standalone-chat"
          >
            {sidebar && (
              <>
                <ResizablePanel
                  id="thread-history"
                  order={1}
                  defaultSize={25}
                  minSize={20}
                  className="relative min-w-[380px]"
                >
                  <ThreadList
                    onThreadSelect={async (id) => {
                      await setThreadId(id);
                    }}
                    onMutateReady={(fn) => setMutateThreads(() => fn)}
                    onClose={() => setSidebar(null)}
                    onInterruptCountChange={setInterruptCount}
                  />
                </ResizablePanel>
                <ResizableHandle />
              </>
            )}

            <ResizablePanel
              id="chat"
              className="relative flex flex-col"
              order={2}
            >
              <ChatProvider
                activeAssistant={assistant}
                onHistoryRevalidate={() => mutateThreads?.()}
              >
                <ChatInterface assistant={assistant} />
              </ChatProvider>
            </ResizablePanel>
          </ResizablePanelGroup>
          )}
        </div>
      </div>
    </>
  );
}

function HomePageContent() {
  const [config, setConfig] = useState<StandaloneConfig | null>(null);
  const [configDialogOpen, setConfigDialogOpen] = useState(false);
  const [assistantId, setAssistantId] = useQueryState("assistantId");
  // [2026-06-08] Why: branded welcome shown every session start before the chat. Changed: added entered gate.
  const [entered, setEntered] = useState(false);

  // On mount, check for saved config, otherwise show config dialog
  useEffect(() => {
    const savedConfig = getConfig();
    if (savedConfig) {
      setConfig(savedConfig);
      // [2026-06-11] Why: graphs renamed agent -> deep_agent/standard_agent; stale ?assistantId=agent
      // URLs hit HTTP 404 "Graph 'agent' not found". Changed: also migrate the legacy query param.
      if (!assistantId || assistantId === "agent") {
        setAssistantId(savedConfig.assistantId);
      }
    } else {
      setConfigDialogOpen(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // If config changes, update the assistantId
  useEffect(() => {
    if (config && !assistantId) {
      setAssistantId(config.assistantId);
    }
  }, [config, assistantId, setAssistantId]);

  const handleSaveConfig = useCallback((newConfig: StandaloneConfig) => {
    saveConfig(newConfig);
    setConfig(newConfig);
  }, []);

  const langsmithApiKey =
    config?.langsmithApiKey || process.env.NEXT_PUBLIC_LANGSMITH_API_KEY || "";

  // Branded startup page — always shown first each session.
  if (!entered) {
    return <WelcomeScreen onEnter={() => setEntered(true)} />;
  }

  if (!config) {
    return (
      <>
        <ConfigDialog
          open={configDialogOpen}
          onOpenChange={setConfigDialogOpen}
          onSave={handleSaveConfig}
        />
        <div className="flex h-screen items-center justify-center">
          <div className="text-center">
            <h1 className="text-2xl font-bold">Welcome to Standalone Chat</h1>
            <p className="mt-2 text-muted-foreground">
              Configure your deployment to get started
            </p>
            <Button
              onClick={() => setConfigDialogOpen(true)}
              className="mt-4"
            >
              Open Configuration
            </Button>
          </div>
        </div>
      </>
    );
  }

  return (
    <ClientProvider
      deploymentUrl={config.deploymentUrl}
      apiKey={langsmithApiKey}
    >
      <HomePageInner
        config={config}
        configDialogOpen={configDialogOpen}
        setConfigDialogOpen={setConfigDialogOpen}
        handleSaveConfig={handleSaveConfig}
      />
    </ClientProvider>
  );
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-screen items-center justify-center">
          <p className="text-muted-foreground">Loading...</p>
        </div>
      }
    >
      <HomePageContent />
    </Suspense>
  );
}
