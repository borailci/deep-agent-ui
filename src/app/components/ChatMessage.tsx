"use client";

import React, { useMemo, useState, useCallback } from "react";
import {
  CircleCheck,
  Loader2,
  ChevronUp,
  ChevronDown,
} from "lucide-react";
import { ToolCallBox } from "@/app/components/ToolCallBox";
import { MarkdownContent } from "@/app/components/MarkdownContent";
// [2026-06-09] Why: render the answer's "Source files" as clickable, expandable refs. Changed: new panel + parser.
import { SourceFilesPanel } from "@/app/components/SourceFilesPanel";
import { extractSourceFiles } from "@/app/utils/sourceFiles";
import type {
  SubAgent,
  ToolCall,
  ActionRequest,
  ReviewConfig,
} from "@/app/types/types";
import { Message } from "@langchain/langgraph-sdk";
import {
  extractSubAgentContent,
  extractStringFromMessageContent,
} from "@/app/utils/utils";
import { cn } from "@/lib/utils";

// [2026-06-11] Why: live sub-agent activity rows need a one-line arg summary per tool call.
// Changed: pick the most descriptive string arg for display.
const formatToolArg = (args: Record<string, unknown> | undefined): string => {
  for (const key of ["path", "file_path", "query", "pattern", "command", "description"]) {
    const v = args?.[key];
    if (typeof v === "string" && v) return v;
  }
  const first = Object.values(args ?? {}).find(
    (v) => typeof v === "string" && v
  );
  return (first as string) ?? "";
};

interface ChatMessageProps {
  message: Message;
  toolCalls: ToolCall[];
  isLoading?: boolean;
  actionRequestsMap?: Map<string, ActionRequest>;
  reviewConfigsMap?: Map<string, ReviewConfig>;
  ui?: any[];
  stream?: any;
  onResumeInterrupt?: (value: any) => void;
  graphId?: string;
  // [2026-06-08] Why: number sub-agents globally across the conversation. Changed: offset from parent.
  subAgentOffset?: number;
}

export const ChatMessage = React.memo<ChatMessageProps>(
  ({
    message,
    toolCalls,
    isLoading,
    actionRequestsMap,
    reviewConfigsMap,
    ui,
    stream,
    onResumeInterrupt,
    graphId,
    subAgentOffset = 0,
  }) => {
    const isUser = message.type === "human";
    const messageContent = extractStringFromMessageContent(message);
    // [2026-06-09] Why: split off the "Source files" section so it can render as clickable refs. Changed: parse AI answers.
    const { body, sourcePaths } = useMemo(() => {
      if (isUser) return { body: messageContent, sourcePaths: [] as string[] };
      const parsed = extractSourceFiles(messageContent);
      return { body: parsed.body, sourcePaths: parsed.paths };
    }, [isUser, messageContent]);
    // Map repo-relative paths to file content the agent already read in this thread.
    const fileContents = useMemo(() => {
      const map = new Map<string, string>();
      for (const tc of toolCalls) {
        if (tc.name !== "read_file") continue;
        const args = (tc.args ?? {}) as Record<string, unknown>;
        const p = (args["path"] ?? args["file_path"]) as string | undefined;
        if (p && typeof tc.result === "string") map.set(p, tc.result);
      }
      return map;
    }, [toolCalls]);
    const getSourceContent = useCallback(
      (path: string): string | null => {
        const exact = fileContents.get(path);
        if (exact) return exact;
        for (const [k, v] of fileContents) {
          if (k.endsWith(path) || path.endsWith(k)) return v;
        }
        return null;
      },
      [fileContents]
    );
    const hasContent = body && body.trim() !== "";
    const hasToolCalls = toolCalls.length > 0;
    const subAgents = useMemo(() => {
      return toolCalls
        .filter((toolCall: ToolCall) => {
          return (
            toolCall.name === "task" &&
            toolCall.args["subagent_type"] &&
            toolCall.args["subagent_type"] !== "" &&
            toolCall.args["subagent_type"] !== null
          );
        })
        .map((toolCall: ToolCall) => {
          const subagentType = (toolCall.args as Record<string, unknown>)[
            "subagent_type"
          ] as string;
          return {
            id: toolCall.id,
            name: toolCall.name,
            subAgentName: subagentType,
            input: toolCall.args,
            output: toolCall.result ? { result: toolCall.result } : undefined,
            status: toolCall.status,
          } as SubAgent;
        });
    }, [toolCalls]);

    const [expandedSubAgents, setExpandedSubAgents] = useState<
      Record<string, boolean>
    >({});
    // [2026-06-11] Why: live sub-agent view should auto-shrink to its return once finished.
    // Changed: default expanded while running, collapsed when done; manual toggle still wins.
    const isSubAgentExpanded = useCallback(
      (id: string, done: boolean) => expandedSubAgents[id] ?? !done,
      [expandedSubAgents]
    );
    const toggleSubAgent = useCallback((id: string, done: boolean) => {
      setExpandedSubAgents((prev) => ({
        ...prev,
        [id]: !(prev[id] ?? !done),
      }));
    }, []);

    return (
      <div
        className={cn(
          "flex w-full max-w-full overflow-x-hidden",
          isUser && "flex-row-reverse"
        )}
      >
        <div
          className={cn(
            "min-w-0 max-w-full",
            isUser ? "max-w-[70%]" : "w-full"
          )}
        >
          {hasContent && (
            <div className={cn("relative flex items-end gap-0")}>
              <div
                className={cn(
                  "mt-4 overflow-hidden break-words text-sm font-normal leading-[150%]",
                  isUser
                    ? "rounded-xl rounded-br-none border border-border px-3 py-2 text-foreground"
                    : "text-primary"
                )}
                style={
                  isUser
                    ? { backgroundColor: "var(--color-user-message-bg)" }
                    : undefined
                }
              >
                {isUser ? (
                  <p className="m-0 whitespace-pre-wrap break-words text-sm leading-relaxed">
                    {messageContent}
                  </p>
                ) : hasContent ? (
                  <MarkdownContent content={body} />
                ) : null}
              </div>
            </div>
          )}
          {/* [2026-06-09] Why: clickable, expandable source-file references. Changed: render parsed paths. */}
          {!isUser && sourcePaths.length > 0 && (
            <SourceFilesPanel paths={sourcePaths} getContent={getSourceContent} />
          )}
          {hasToolCalls && (
            <div className="mt-4 flex w-full flex-col">
              {toolCalls.map((toolCall: ToolCall) => {
                if (toolCall.name === "task") return null;
                const toolCallGenUiComponent = ui?.find(
                  (u) => u.metadata?.tool_call_id === toolCall.id
                );
                const actionRequest = actionRequestsMap?.get(toolCall.name);
                const reviewConfig = reviewConfigsMap?.get(toolCall.name);
                return (
                  <ToolCallBox
                    key={toolCall.id}
                    toolCall={toolCall}
                    uiComponent={toolCallGenUiComponent}
                    stream={stream}
                    graphId={graphId}
                    actionRequest={actionRequest}
                    reviewConfig={reviewConfig}
                    onResume={onResumeInterrupt}
                    isLoading={isLoading}
                  />
                );
              })}
            </div>
          )}
          {/* [2026-06-08] Why: surface sub-agent dispatch/return + number + status for the deep agent. Changed: numbered, status-badged sub-agent cards. */}
          {!isUser && subAgents.length > 0 && (
            <div className="mt-4 flex w-full max-w-full flex-col gap-3">
              {subAgents.map((subAgent, i) => {
                const number = subAgentOffset + i + 1;
                const done = !!subAgent.output;
                // [2026-06-11] Why: show what the sub-agent does while it runs. Changed: read the
                // live subgraph stream (SDK 1.9 SubagentManager) keyed by the task tool-call id.
                const live = stream?.getSubagent?.(subAgent.id);
                const liveToolCalls: Array<{
                  id: string;
                  call: { name: string; args?: Record<string, unknown> };
                  state: string;
                }> = live?.toolCalls ?? [];
                const expanded = isSubAgentExpanded(subAgent.id, done);
                return (
                  <div
                    key={subAgent.id}
                    className="w-full rounded-lg border border-border bg-card/60 backdrop-blur-sm"
                  >
                    <button
                      type="button"
                      onClick={() => toggleSubAgent(subAgent.id, done)}
                      className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left"
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-primary/15 px-1.5 text-[11px] font-bold text-primary">
                          {number}
                        </span>
                        <span className="truncate text-sm font-semibold text-foreground">
                          Sub-agent
                        </span>
                        <span className="truncate font-mono text-xs text-muted-foreground">
                          {subAgent.subAgentName}
                        </span>
                      </span>
                      <span className="flex shrink-0 items-center gap-1.5 text-xs">
                        {liveToolCalls.length > 0 && (
                          <span className="text-muted-foreground">
                            {liveToolCalls.length} tool call
                            {liveToolCalls.length === 1 ? "" : "s"}
                          </span>
                        )}
                        {done ? (
                          <span className="flex items-center gap-1 text-success">
                            <CircleCheck className="h-3.5 w-3.5" />
                            Returned
                          </span>
                        ) : (
                          <span className="flex items-center gap-1 text-warning">
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            Running
                          </span>
                        )}
                        {expanded ? (
                          <ChevronUp className="h-3.5 w-3.5 text-muted-foreground" />
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
                        )}
                      </span>
                    </button>
                    {expanded ? (
                      <div className="border-t border-border px-4 py-3">
                        <h4 className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-primary/70">
                          Dispatch
                        </h4>
                        <div className="mb-4">
                          <MarkdownContent
                            content={extractSubAgentContent(subAgent.input)}
                          />
                        </div>
                        {/* [2026-06-11] Why: surface the sub-agent's workflow live. Changed: compact tool-call feed from the subgraph stream. */}
                        {liveToolCalls.length > 0 && (
                          <>
                            <h4 className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-primary/70">
                              Activity
                            </h4>
                            <div className="mb-4 flex flex-col gap-1">
                              {liveToolCalls.map((tc) => (
                                <div
                                  key={tc.id}
                                  className="flex items-center gap-2 rounded-md bg-accent/40 px-2.5 py-1.5 text-xs"
                                >
                                  {tc.state === "pending" ? (
                                    <Loader2 className="h-3 w-3 shrink-0 animate-spin text-warning" />
                                  ) : (
                                    <CircleCheck className="h-3 w-3 shrink-0 text-success" />
                                  )}
                                  <span className="shrink-0 font-mono font-semibold text-foreground">
                                    {tc.call.name}
                                  </span>
                                  <span className="truncate text-muted-foreground">
                                    {formatToolArg(tc.call.args)}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </>
                        )}
                        {subAgent.output ? (
                          <>
                            <h4 className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-primary/70">
                              Return
                            </h4>
                            <MarkdownContent
                              content={extractSubAgentContent(subAgent.output)}
                            />
                          </>
                        ) : liveToolCalls.length === 0 ? (
                          <p className="text-xs italic text-muted-foreground">
                            Sub-agent is still working…
                          </p>
                        ) : null}
                      </div>
                    ) : (
                      /* [2026-06-11] Why: finished sub-agent shrinks but should still show its return. Changed: clamped return preview when collapsed. */
                      done && (
                        <div className="max-h-24 overflow-hidden border-t border-border px-4 py-2.5 text-xs text-muted-foreground [mask-image:linear-gradient(to_bottom,black_55%,transparent)]">
                          <MarkdownContent
                            content={extractSubAgentContent(subAgent.output)}
                          />
                        </div>
                      )
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    );
  }
);

ChatMessage.displayName = "ChatMessage";
