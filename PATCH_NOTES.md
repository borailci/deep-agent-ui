# Patch Notes

## v1.2.0 — Wiki Generation & Enhanced Backend (2026-03-28)

### Backend Changes (transparent to UI)
- **Wiki Generation Engine** — agent can now auto-generate structured wiki documentation for any repo
  - 2-phase pipeline: file tree + README → LLM → wiki structure → RAG-powered page content with Mermaid diagrams
  - 6 new REST endpoints: `GET/POST/DELETE /wiki/*` for generate, status polling, page retrieval, cache management
  - Wiki cache at `~/.deepwiki-data/wikicache/{hash}.json` with crash-recovery resume support
- **2 new agent tools**: `generate_wiki(repo_url)` and `get_wiki(repo_url)` — users can say "generate a wiki for text-clustering" in chat
- **LLM upgraded**: `gemini-3-flash-preview` via Vertex AI Express (global endpoint)
- **Embedding model**: `gemini-embedding-001` via Vertex AI (replaces `text-embedding-004`)
- **Agent flow logging**: clean per-session log files (`api/logs/agent_*.log`) with emoji-rich step-by-step trace of LLM decisions, tool calls, and results
- **Per-session logging**: removed monolithic `application.log` — now `session_*.log` (FastAPI) + `agent_*.log` (LangGraph) per server start

### UI Changes
- No UI code changes — all improvements are backend-side and transparent to the user

### What's Next
- v2.0.0: Custom Next.js wiki viewer frontend — dedicated wiki page browser with tree sidebar, Mermaid rendering, and separate Q&A chat

---

## v1.1.1 — Vertex AI + RAG Tools in Chat UI (2026-03-27)

### Added
- Deep Agent now has three RAG tools wired in: `check_repo`, `ingest_repo`, `search_repo`
- Users can ask the chat UI to index and query any repo by URL — agent selects the right tool automatically
- Vertex AI `gemini-2.5-flash` is now the primary LLM powering the chat agent (replaces free-tier AI Studio)
- Structured logging active on backend: every chat request, tool call, and API error is logged to `api/logs/application.log`

### Changed
- No UI code changes — all improvements are backend-side and transparent to the user

### What's Next
- v1.2.0: Wiki generation engine (backend) — structured wiki pages with Mermaid diagrams, JSON cache
- v2.0.0: Custom wiki viewer frontend replacing the current LangChain template UI

---

## v1.1.0 — Backend RAG API Live (2026-03-27)

### Added
- Backend now exposes a FastAPI service at port 8001 with `/pipeline/ingest`, `/pipeline/status`, `/pipeline/check`, and `/ask` endpoints
- RAG-powered Q&A available: send a repo URL + question to `/ask`, get a code-grounded answer
- Streaming support: set `stream: true` in the `/ask` request body for SSE token-by-token output

### Changed
- No UI changes in this release — backend infrastructure work only

### What's Next
- v1.2.0: Wiki generation engine (backend) — structured wiki pages with Mermaid diagrams, JSON cache
- v2.0.0: Custom wiki viewer frontend replacing the current LangChain template UI

---

## v1.0.0 - Deep Agents UI Deployment
- **Initial Setup**: LangChain'in resmi `deep-agents-ui` GitHub reposu yerel sunucuya klonlandı.
- **Dependencies**: Next.js arayüzü için gerekli olan tüm bağımlılıklar `yarn install` komutu kullanılarak yüklendi.
- **Documentation**: Projenin nasıl başlatılacağını ve yerel backend portuyla (2024) nasıl eşleşeceğini anlatan Türkçe bilgilendirme notu `README.md` dosyasının en başına eklendi.
