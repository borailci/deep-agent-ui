# Patch Notes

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
