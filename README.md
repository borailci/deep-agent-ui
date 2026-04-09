# Deep Agent UI — Codebase Q&A Frontend

Chat interface for the DeepWiki graduation project. Connects to the shared LangGraph backend and lets you compare a baseline `Agent` against the advanced `Deep Agent` on the same repository question.

Built on the official [LangChain Deep Agents UI](https://github.com/langchain-ai/deep-agents-ui) template (Next.js + React).

## Requirements

- Node.js 18+
- `yarn`
- `deep-agent-backend` running (both services — see below)

## Setup

### 1. Install dependencies

```bash
cd deep-agent-ui
yarn install
```

### 2. Start the UI

```bash
yarn dev
```

Opens at **http://localhost:3000**

### 3. Connect to backend

Click **Settings** in the top-right corner and enter:

- **Deployment URL:** `http://localhost:2024`

Then use the header selector to switch between:

- `Agent` → `standard_agent`
- `Deep Agent` → `deep_agent`

## Running the Full Stack

Preferred local workflow from the repo root:

```bash
make dev
```

This starts:

- LangGraph agent on `http://127.0.0.1:2024`
- Next.js UI on `http://localhost:3000`

Use the full stack only when you also need the REST/wiki API:

```bash
make dev-full
```

That also starts:

- FastAPI RAG service on `http://127.0.0.1:8001`

If old LangGraph runs are replayed on startup, clear local dev state and restart:

```bash
make clean-dev-state
```

Docker Compose remains a later option. The current default is native one-command local startup.

Then open http://localhost:3000 and configure Settings as above.

## Requirement Checklist

- Week 2
  - LangChain UI fork is running locally
  - Connects to the backend through `langgraph dev`
- Week 3
  - One UI can switch between `Agent` and `Deep Agent`
  - Switching architectures starts a fresh thread context
  - Thread history is separated per selected architecture

## How to Use

The UI supports two backend graphs:

- `Agent` — baseline comparison agent with only `read_file`, `get_repo_structure`, and `search_rag`
- `Deep Agent` — advanced agent with planning, RAG ingestion/search, and wiki delegation

Both modes can search any Git repository — remote or local.

### Example prompts

```
Search the repository at /home/user/myproject and explain its architecture
```

```
Index https://github.com/owner/repo and tell me how authentication works
```

```
What API endpoints does this project expose?
```

```
How does the data pipeline work in /home/user/myproject?
```

In `Deep Agent` mode, the assistant will automatically:
1. Call `check_repo` to see if the repo is already indexed
2. Call `ingest_repo` to clone and build the vector index if needed
3. Call `search_repo` to retrieve relevant code chunks and generate a grounded answer

In `Agent` mode, the baseline assistant stays limited to the three rubric tools and does not use planning, shell access, file writing, or sub-agents.

## Services Overview

| Service | Port | Repo |
|---------|------|------|
| Next.js UI | 3000 | `deep-agent-ui` (this repo) |
| LangGraph agent | 2024 | `deep-agent-backend` |
| FastAPI RAG API | 8001 | `deep-agent-backend` (optional for UI chat) |

## Roadmap

- v1.x — RAG pipeline + LangGraph agent (current)
- v2.0 — Custom wiki viewer UI (replaces this template)
- v2.1 — DeepResearch mode, multi-provider LLM, private repos
- v2.2 — Docker deployment, Ollama local mode

## Notes

- Normal UI chat only requires the LangGraph backend on `:2024`.
- The shared local SWE-QA dataset root is `../datasets/swe-qa` relative to `deep-agent-backend/`.
