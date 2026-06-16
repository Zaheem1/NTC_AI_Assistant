# NTC Enterprise AI Assistant

Production-style MVP for an internal enterprise AI assistant: **React UI**, **FastAPI**, **PostgreSQL**, **Redis**, **Qdrant RAG**, audit logging, admin & monitoring.

## Features

| Module | Status |
|--------|--------|
| Auth (JWT) | ✅ Dev login; LDAP-ready architecture |
| AI Chat | ✅ SSE streaming, Postgres history |
| RAG | ✅ LlamaIndex + FastEmbed + Qdrant |
| Knowledge Center | ✅ Upload, parse, index, re-index |
| Admin Portal | ✅ Users, stats, audit logs (admin role) |
| Monitoring | ✅ Health checks + Prometheus `/metrics` |
| Message feedback | ✅ Thumbs up/down + admin satisfaction stats |
| Rate limiting | ✅ Redis-backed limits on login/chat/upload |
| CI/CD | ✅ GitHub Actions (pytest + frontend build) |
| Ollama LLM | ✅ Optional (`docker compose --profile llm up`) |

## Quick start

### 1. Start infrastructure + API

```bash
docker compose up --build
```

- API docs: http://localhost:8000/docs  
- Qdrant: http://localhost:6333  

### 2. Start UI

```bash
npm install
npm run dev
```

- UI: http://localhost:5173  

### 3. Use the app

1. **Auth** → sign in as `demo` / `demo` (or `admin` / `admin` for Admin)
2. **Knowledge** → upload a PDF or DOCX (department = IT)
3. Wait until status = `indexed`
4. **Chat** → ask a question · rate answers with 👍/👎
5. **Admin** (`admin`/`admin`) → view satisfaction metrics and audit logs

### Optional: local LLM via Ollama

```bash
docker compose --profile llm up --build
docker exec -it <ollama-container> ollama pull qwen2.5:3b
```

Set `OLLAMA_BASE_URL=http://ollama:11434` on the backend service.

## Architecture

```text
React (Vite) ──proxy──► FastAPI
                           ├── PostgreSQL (users, chats, documents, audit)
                           ├── Redis (ready for sessions/cache)
                           ├── Qdrant (vector store)
                           └── Ollama (optional LLM)
```

### RAG pipeline

```text
Upload → Parse (PDF/DOCX/CSV/XLSX) → Chunk → Embed (FastEmbed) → Qdrant
Query  → Embed → Vector search → Context → LLM (Ollama or RAG fallback)
```

## API overview

| Endpoint | Description |
|----------|-------------|
| `POST /api/v1/auth/login` | JWT login |
| `GET /api/v1/conversations` | List chats |
| `POST /api/v1/chat/stream` | RAG chat (SSE) |
| `POST /api/v1/documents/upload` | Upload + index |
| `GET /api/v1/admin/stats` | Admin metrics |
| `GET /api/v1/monitoring/status` | Service health |

## Project layout

```text
src/                 React frontend
backend/app/         FastAPI application
docker-compose.yml   Postgres, Redis, Qdrant, API
```

## Security notes (production)

- Change `JWT_SECRET_KEY`
- Replace stub auth with LDAP/AD or OIDC
- Run behind TLS reverse proxy
- Restrict CORS origins
- Scan uploads with AV + size limits (25MB default)

## Development without Docker

```bash
# Backend
cd backend
pip install -r requirements.txt
alembic upgrade head
uvicorn app.main:app --reload --port 8000

# Frontend
npm run dev
```

Requires local Postgres, Redis, and Qdrant with env vars from `backend/app/core/settings.py`.
