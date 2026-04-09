import useSWRInfinite from "swr/infinite";
import type { Thread } from "@langchain/langgraph-sdk";
import { Client } from "@langchain/langgraph-sdk";
import { getConfig } from "@/lib/config";

export interface ThreadItem {
  id: string;
  updatedAt: Date;
  status: Thread["status"];
  title: string;
  description: string;
  graphId?: string;
}

const DEFAULT_PAGE_SIZE = 20;

export function useThreads(props: {
  status?: Thread["status"];
  limit?: number;
  graphId: string;
}) {
  const pageSize = props.limit || DEFAULT_PAGE_SIZE;

  return useSWRInfinite(
    (pageIndex: number, previousPageData: ThreadItem[] | null) => {
      const config = getConfig();
      const apiKey =
        config?.langsmithApiKey ||
        process.env.NEXT_PUBLIC_LANGSMITH_API_KEY ||
        "";

      if (!config) {
        return null;
      }

      // If the previous page returned no items, we've reached the end
      if (previousPageData && previousPageData.length === 0) {
        return null;
      }

      return {
        kind: "threads" as const,
        pageIndex,
        pageSize,
        deploymentUrl: config.deploymentUrl,
        apiKey,
        status: props?.status,
        graphId: props.graphId,
      };
    },
    async ({
      deploymentUrl,
      apiKey,
      status,
      pageIndex,
      pageSize,
      graphId,
    }: {
      kind: "threads";
      pageIndex: number;
      pageSize: number;
      deploymentUrl: string;
      apiKey: string;
      status?: Thread["status"];
      graphId: string;
    }) => {
      const client = new Client({
        apiUrl: deploymentUrl,
        defaultHeaders: apiKey ? { "X-Api-Key": apiKey } : {},
      });

      const threads = await client.threads.search({
        limit: pageSize,
        offset: pageIndex * pageSize,
        sortBy: "updated_at" as const,
        sortOrder: "desc" as const,
        status,
      });

      return threads
        .filter((thread) => {
          const values =
            thread.values && typeof thread.values === "object"
              ? (thread.values as any)
              : undefined;
          return (values?.activeGraphId ?? "") === graphId;
        })
        .map((thread): ThreadItem => {
          let title = "Untitled Thread";
          let description = "";
          let threadGraphId = graphId;

          try {
            if (thread.values && typeof thread.values === "object") {
              const values = thread.values as any;
              threadGraphId = values.activeGraphId || graphId;
              const firstHumanMessage = values.messages.find(
                (m: any) => m.type === "human"
              );
              if (firstHumanMessage?.content) {
                const content =
                  typeof firstHumanMessage.content === "string"
                    ? firstHumanMessage.content
                    : firstHumanMessage.content[0]?.text || "";
                title =
                  content.slice(0, 50) + (content.length > 50 ? "..." : "");
              }
              const firstAiMessage = values.messages.find(
                (m: any) => m.type === "ai"
              );
              if (firstAiMessage?.content) {
                const content =
                  typeof firstAiMessage.content === "string"
                    ? firstAiMessage.content
                    : firstAiMessage.content[0]?.text || "";
                description = content.slice(0, 100);
              }
            }
          } catch {
            title = `Thread ${thread.thread_id.slice(0, 8)}`;
          }

          return {
            id: thread.thread_id,
            updatedAt: new Date(thread.updated_at),
            status: thread.status,
            title,
            description,
            graphId: threadGraphId,
          };
        });
    },
    {
      revalidateFirstPage: true,
      revalidateOnFocus: true,
    }
  );
}
