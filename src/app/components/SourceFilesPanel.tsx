"use client";

// [2026-06-09] Why: make the answer's "Source files" paths clickable so the user can read
// the referenced file without leaving the chat. Changed: new expandable panel backed by the
// read_file results already retrieved in this thread (no extra backend call).
import React, { useState } from "react";
import { FileCode, ChevronDown, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface SourceFilesPanelProps {
  paths: string[];
  /** Resolve a path to file content already retrieved in this thread, if any. */
  getContent: (path: string) => string | null;
}

export function SourceFilesPanel({ paths, getContent }: SourceFilesPanelProps) {
  const [open, setOpen] = useState<Record<string, boolean>>({});

  return (
    <div className="mt-4 w-full">
      <h4 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-primary/70">
        Source files
      </h4>
      <div className="flex flex-col gap-1.5">
        {paths.map((path) => {
          const content = getContent(path);
          const isOpen = !!open[path];
          return (
            <div
              key={path}
              className="overflow-hidden rounded-lg border border-border bg-card/60 backdrop-blur-sm"
            >
              <button
                type="button"
                onClick={() => setOpen((p) => ({ ...p, [path]: !p[path] }))}
                className="flex w-full items-center gap-2 px-3 py-2 text-left hover:bg-accent/40"
              >
                {isOpen ? (
                  <ChevronDown className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                ) : (
                  <ChevronRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                )}
                <FileCode className="h-3.5 w-3.5 shrink-0 text-primary" />
                <span className="truncate font-mono text-xs text-foreground">
                  {path}
                </span>
                <span
                  className={cn(
                    "ml-auto shrink-0 text-[10px]",
                    content ? "text-success" : "text-muted-foreground"
                  )}
                >
                  {content ? "retrieved" : "not retrieved"}
                </span>
              </button>
              {isOpen && (
                <div className="border-t border-border">
                  {content ? (
                    <pre className="max-h-[420px] overflow-auto bg-surface px-3 py-2 text-xs leading-relaxed">
                      <code>{content}</code>
                    </pre>
                  ) : (
                    <p className="px-3 py-2 text-xs italic text-muted-foreground">
                      This file was not read directly in this thread, so its
                      contents are not available to display here.
                    </p>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
