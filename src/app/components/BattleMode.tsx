"use client";

// [2026-06-08] Why: LMArena-style battle, same question to both agents, blind A/B compare + vote. Changed: new component.
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  FormEvent,
} from "react";
import { useStream } from "@langchain/langgraph-sdk/react";
import { useQueryState } from "nuqs";
import { Loader2, Square, ArrowUp, Trophy, Sparkles, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@/components/ui/select";
import { MarkdownContent } from "@/app/components/MarkdownContent";
import { sampleQuestions } from "@/app/data/starterQuestions";
import { useClient } from "@/providers/ClientProvider";
import { extractStringFromMessageContent } from "@/app/utils/utils";
import type { StateType } from "@/app/hooks/useChat";
import { cn } from "@/lib/utils";

// [2026-06-09] Why: user asked to drop the "(RAG)" / "(Agentic)" suffixes. Changed: plain names.
const GRAPHS = {
  standard_agent: "Standard Agent",
  deep_agent: "Deep Agent",
} as const;
type GraphId = keyof typeof GRAPHS;

// [2026-06-09] Why: battle showed only a spinner, hiding what each model was doing live.
// Changed: turn a streamed tool call into a short human-readable activity label.
function describeStep(name: string, args: Record<string, unknown>): string {
  switch (name) {
    case "write_todos": {
      const n = Array.isArray(args.todos) ? args.todos.length : 0;
      return `Planning ${n} step${n === 1 ? "" : "s"}`;
    }
    case "task": {
      const sub = (args.subagent_type as string) || "sub-agent";
      const desc = (args.description as string) || "";
      return desc ? `${sub}: ${desc}` : `Delegating to ${sub}`;
    }
    case "search_rag":
    case "search_repo":
      return `Searching: ${(args.query as string) || ""}`;
    case "read_file":
      return `Reading ${(args.path as string) || (args.file_path as string) || ""}`;
    case "get_repo_structure":
      return "Mapping repo structure";
    case "ingest_repo":
      return "Indexing repository";
    case "check_repo":
      return "Checking index";
    case "list_local_repos":
      return "Listing repositories";
    default:
      return name;
  }
}

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Vote = "A" | "tie" | "B";

// [2026-06-09] Why: battle also needs LLM profile selection (header selects are hidden in battle). Changed: local options.
const MODEL_OPTIONS: { id: string; label: string }[] = [
  { id: "gemini", label: "Gemini" },
  { id: "qwen3-coder", label: "Qwen3 Coder" },
];

// --- One blind column, bound to a single resolved assistant ---------------
interface ColumnProps {
  side: "A" | "B";
  assistantId: string;
  graphId: GraphId;
  question: string;
  revealed: boolean;
  modelProfile: string;
  onStatus: (side: "A" | "B", loading: boolean) => void;
}

function BattleColumn({
  side,
  assistantId,
  graphId,
  question,
  revealed,
  modelProfile,
  onStatus,
}: ColumnProps) {
  const client = useClient();
  const [threadId, setThreadId] = useState<string | null>(null);
  const submittedRef = useRef(false);

  const stream = useStream<StateType>({
    assistantId,
    client: client ?? undefined,
    threadId,
    onThreadId: setThreadId,
    defaultHeaders: { "x-auth-scheme": "langsmith" },
  });

  // Fire the question exactly once when this column mounts.
  useEffect(() => {
    if (submittedRef.current || !question) return;
    submittedRef.current = true;
    stream.submit(
      { messages: [{ type: "human", content: question }] },
      // [2026-06-09] Why: route the battle run to the chosen LLM profile. Changed: pass model_profile.
      {
        config: {
          recursion_limit: 250,
          configurable: { model_profile: modelProfile },
        },
      }
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    onStatus(side, stream.isLoading);
  }, [side, stream.isLoading, onStatus]);

  // [2026-06-09] Why: surface live agent activity, not just a spinner. Changed: build an
  // ordered step list (tool call → result) from the stream, mirroring ChatInterface's parser.
  const { answer, steps } = useMemo(() => {
    let ans = "";
    type Step = { id: string; label: string; done: boolean };
    const list: Step[] = [];
    const byId = new Map<string, Step>();
    for (const m of stream.messages) {
      if (m.type === "ai") {
        const text = extractStringFromMessageContent(m);
        if (text.trim()) ans = text;
        const raw: Array<{
          id?: string;
          name?: string;
          type?: string;
          args?: unknown;
          input?: unknown;
          function?: { name?: string; arguments?: unknown };
        }> = [];
        if (Array.isArray(m.additional_kwargs?.tool_calls)) {
          raw.push(...m.additional_kwargs.tool_calls);
        } else if (Array.isArray(m.tool_calls)) {
          raw.push(...m.tool_calls.filter((t: { name?: string }) => t.name !== ""));
        } else if (Array.isArray(m.content)) {
          raw.push(
            ...m.content.filter((b: { type?: string }) => b.type === "tool_use")
          );
        }
        for (const c of raw) {
          const name = c.function?.name || c.name || c.type || "";
          if (!name) continue;
          let args: unknown = c.function?.arguments || c.args || c.input || {};
          if (typeof args === "string") {
            try {
              args = JSON.parse(args);
            } catch {
              args = {};
            }
          }
          const id = c.id || `${name}-${list.length}`;
          const step: Step = {
            id,
            label: describeStep(name, args as Record<string, unknown>),
            done: false,
          };
          list.push(step);
          byId.set(id, step);
        }
      } else if (m.type === "tool") {
        const step = m.tool_call_id ? byId.get(m.tool_call_id) : undefined;
        if (step) step.done = true;
      }
    }
    return { answer: ans, steps: list };
  }, [stream.messages]);

  return (
    <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
      <div className="flex items-center justify-between border-b border-border px-4 py-2">
        <span className="flex items-center gap-2 text-sm font-semibold">
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-accent text-primary">
            {side}
          </span>
          {revealed ? GRAPHS[graphId] : `Model ${side}`}
        </span>
        <span className="text-xs text-muted-foreground">
          {steps.length > 0 && `${steps.length} tool calls`}
        </span>
      </div>
      <div className="flex-1 overflow-y-auto px-5 py-4">
        {stream.error != null && (
          <p className="text-sm text-destructive">
            {String((stream.error as Error)?.message ?? stream.error)}
          </p>
        )}
        {/* [2026-06-09] Why: live progress feed so the user sees what the model is doing now. */}
        {steps.length > 0 && (!answer || stream.isLoading) && (
          <div className="mb-4 space-y-1.5 rounded-lg border border-border/60 bg-card/40 p-3">
            {steps.map((s) => (
              <div
                key={s.id}
                className="flex items-center gap-2 text-xs"
              >
                {s.done ? (
                  <Check className="h-3.5 w-3.5 shrink-0 text-primary" />
                ) : (
                  <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-primary" />
                )}
                <span
                  className={cn(
                    "truncate",
                    s.done ? "text-muted-foreground" : "text-foreground"
                  )}
                >
                  {s.label}
                </span>
              </div>
            ))}
          </div>
        )}
        {!answer && steps.length === 0 && stream.isLoading && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" />
            Thinking…
          </div>
        )}
        {answer && <MarkdownContent content={answer} />}
        {answer && stream.isLoading && (
          <span className="mt-2 inline-block h-3 w-3 animate-pulse rounded-full bg-primary" />
        )}
      </div>
    </div>
  );
}

// --- Battle container ------------------------------------------------------
export function BattleMode() {
  const client = useClient();
  const [ids, setIds] = useState<Record<GraphId, string> | null>(null);
  const [input, setInput] = useState("");
  const [question, setQuestion] = useState("");
  const [battleId, setBattleId] = useState(0);
  // Per-battle blind assignment: which graph sits in column A vs B.
  const [assign, setAssign] = useState<{ A: GraphId; B: GraphId }>({
    A: "standard_agent",
    B: "deep_agent",
  });
  const [loading, setLoading] = useState<{ A: boolean; B: boolean }>({
    A: false,
    B: false,
  });
  const [vote, setVote] = useState<Vote | null>(null);
  // [2026-06-09] Why: battle needs its own LLM profile picker (header selects hidden in battle). Changed: shared URL state.
  const [modelProfile, setModelProfile] = useQueryState("model");
  // [2026-06-08] Why: battle had no starter prompts. Changed: sample 4 from the shared pool on mount.
  const [starters] = useState(() => sampleQuestions(4));

  // Resolve the default assistant id for each graph once.
  useEffect(() => {
    let cancelled = false;
    async function resolve(graphId: GraphId): Promise<string> {
      if (UUID_RE.test(graphId)) return graphId;
      try {
        const list = await client.assistants.search({ graphId, limit: 100 });
        const def = list.find((a) => a.metadata?.["created_by"] === "system");
        return def?.assistant_id ?? graphId;
      } catch {
        return graphId;
      }
    }
    Promise.all([resolve("standard_agent"), resolve("deep_agent")]).then(
      ([standard, deep]) => {
        if (!cancelled)
          setIds({ standard_agent: standard, deep_agent: deep });
      }
    );
    return () => {
      cancelled = true;
    };
  }, [client]);

  const onStatus = useCallback((side: "A" | "B", isLoading: boolean) => {
    setLoading((prev) =>
      prev[side] === isLoading ? prev : { ...prev, [side]: isLoading }
    );
  }, []);

  const runBattle = useCallback(
    (raw: string) => {
      const q = raw.trim();
      if (!q || !ids) return;
      // Randomize which agent is A vs B so the comparison is blind.
      const flip = Math.random() < 0.5;
      setAssign({
        A: flip ? "deep_agent" : "standard_agent",
        B: flip ? "standard_agent" : "deep_agent",
      });
      setVote(null);
      setLoading({ A: true, B: true });
      setQuestion(q);
      setBattleId((n) => n + 1);
      setInput("");
    },
    [ids]
  );

  const startBattle = useCallback(
    (e?: FormEvent) => {
      e?.preventDefault();
      runBattle(input);
    },
    [runBattle, input]
  );

  const bothDone = !loading.A && !loading.B;
  const revealed = vote !== null;

  const castVote = useCallback(
    (choice: Vote) => {
      if (vote !== null) return;
      setVote(choice);
      const record = {
        ts: new Date().toISOString(),
        question,
        choice,
        winner:
          choice === "tie"
            ? "tie"
            : assign[choice as "A" | "B"],
        mapping: assign,
      };
      try {
        const key = "wikiclaw-battle-votes";
        const prev = JSON.parse(localStorage.getItem(key) || "[]");
        prev.push(record);
        localStorage.setItem(key, JSON.stringify(prev));
      } catch {
        /* non-fatal */
      }
      // eslint-disable-next-line no-console
      console.info("[battle vote]", record);
    },
    [vote, question, assign]
  );

  return (
    <div className="flex h-full flex-1 flex-col overflow-hidden">
      {/* Arena */}
      <div className="flex flex-1 overflow-hidden">
        {!question ? (
          <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
            <Trophy className="h-10 w-10 text-primary" />
            <h2 className="mt-4 text-lg font-semibold">Battle mode</h2>
            <p className="mt-1 max-w-md text-sm text-muted-foreground">
              Ask a question below. Both agents answer the same prompt blind as
              Model A and Model B. Read both, then vote a winner.
            </p>
            {/* [2026-06-08] Why: battle needed starter prompts too. Changed: random chips that launch a battle. */}
            <div className="mt-7 grid w-full max-w-2xl grid-cols-1 gap-2.5 sm:grid-cols-2">
              {starters.map((s) => (
                <button
                  key={s.repo}
                  type="button"
                  disabled={!ids}
                  onClick={() => runBattle(s.q)}
                  className="group flex items-start gap-2.5 rounded-xl border border-border bg-card/60 px-4 py-3 text-left text-sm text-foreground backdrop-blur-sm transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-[0_0_24px_-8px_hsl(var(--primary))] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-primary/70 transition-colors group-hover:text-primary" />
                  <span className="min-w-0">
                    <span className="mb-0.5 block font-mono text-[10px] uppercase tracking-wide text-primary/70">
                      {s.repo}
                    </span>
                    {s.q}
                  </span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="flex flex-1 divide-x divide-border overflow-hidden">
            <BattleColumn
              key={`${battleId}-A`}
              side="A"
              assistantId={ids![assign.A]}
              graphId={assign.A}
              question={question}
              revealed={revealed}
              modelProfile={modelProfile ?? "gemini"}
              onStatus={onStatus}
            />
            <BattleColumn
              key={`${battleId}-B`}
              side="B"
              assistantId={ids![assign.B]}
              graphId={assign.B}
              question={question}
              revealed={revealed}
              modelProfile={modelProfile ?? "gemini"}
              onStatus={onStatus}
            />
          </div>
        )}
      </div>

      {/* Vote bar */}
      {question && (
        <div className="flex flex-col items-center gap-2 border-t border-border bg-sidebar px-4 py-3">
          {revealed ? (
            <p className="text-sm">
              You voted{" "}
              <span className="font-semibold">
                {vote === "tie" ? "Tie" : `Model ${vote}`}
              </span>
              . Reveal. A: <b>{GRAPHS[assign.A]}</b>, B:{" "}
              <b>{GRAPHS[assign.B]}</b>
            </p>
          ) : (
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={!bothDone}
                onClick={() => castVote("A")}
              >
                👈 A is better
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={!bothDone}
                onClick={() => castVote("tie")}
              >
                🤝 Tie
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={!bothDone}
                onClick={() => castVote("B")}
              >
                B is better 👉
              </Button>
              {!bothDone && (
                <span className="ml-2 text-xs text-muted-foreground">
                  waiting for both answers…
                </span>
              )}
            </div>
          )}
        </div>
      )}

      {/* Composer */}
      <div className="flex-shrink-0 bg-background px-4 pb-6 pt-2">
        <form
          onSubmit={startBattle}
          className="mx-auto flex w-full max-w-[1024px] flex-col overflow-hidden rounded-xl border border-border bg-background"
        >
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                startBattle();
              }
            }}
            placeholder={
              ids ? "Ask both agents the same question…" : "Loading agents…"
            }
            className="field-sizing-content resize-none border-0 bg-transparent px-[18px] pb-[13px] pt-[14px] text-sm leading-7 text-foreground outline-none placeholder:text-muted-foreground"
            rows={1}
          />
          <div className="flex items-center justify-between p-3">
            {/* [2026-06-09] Why: pick the LLM profile both columns run on. Changed: model selector in battle composer. */}
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-muted-foreground">
                Model
              </span>
              <Select
                value={modelProfile ?? "gemini"}
                // [2026-06-09] Why: selector re-enabled after answers, so a model picked
                // post-ask silently did not apply to the already-running battle. Changed:
                // lock once a battle is asked; exit battle to switch models.
                onValueChange={(next) => {
                  if (!question) setModelProfile(next);
                }}
                disabled={Boolean(question)}
              >
                <SelectTrigger className="h-8 w-[150px]">
                  <span className="truncate text-left text-sm">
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
              {question && (
                <span className="text-xs text-muted-foreground">
                  (locked — exit battle to switch)
                </span>
              )}
            </div>
            <Button
              type="submit"
              disabled={!ids || !input.trim()}
              className="gap-1.5"
            >
              {loading.A || loading.B ? (
                <>
                  <Square size={14} />
                  Battling…
                </>
              ) : (
                <>
                  <ArrowUp size={18} />
                  Battle
                </>
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
