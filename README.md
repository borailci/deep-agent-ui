# Deep Agent UI — Codebase Q&A Frontend

Chat interface for the DeepWiki graduation project. Connects to the LangGraph Deep Agent backend and lets you ask natural-language questions about any software repository.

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
- **Assistant ID:** `agent`

## Running the Full Stack

Three terminals, run in order:

**Terminal 1 — LangGraph agent (port 2024)**
```bash
cd deep-agent-backend
uv run langgraph dev
```

**Terminal 2 — FastAPI RAG service (port 8001)**
```bash
cd deep-agent-backend
uv run uvicorn api.main:app --port 8001 --reload
```

**Terminal 3 — Next.js UI (port 3000)**
```bash
cd deep-agent-ui
yarn dev
```

Then open http://localhost:3000 and configure Settings as above.

## How to Use

The agent can search any Git repository — remote or local — using RAG (vector search over the codebase).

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

The agent will automatically:
1. Call `check_repo` to see if the repo is already indexed
2. Call `ingest_repo` to clone and build the vector index (if needed)
3. Call `search_repo` to retrieve relevant code chunks and generate a grounded answer

## Services Overview

| Service | Port | Repo |
|---------|------|------|
| Next.js UI | 3000 | `deep-agent-ui` (this repo) |
| LangGraph agent | 2024 | `deep-agent-backend` |
| FastAPI RAG API | 8001 | `deep-agent-backend` |

## Roadmap

- v1.x — RAG pipeline + LangGraph agent (current)
- v2.0 — Custom wiki viewer UI (replaces this template)
- v2.1 — DeepResearch mode, multi-provider LLM, private repos
- v2.2 — Docker deployment, Ollama local mode
