# Observability (Prometheus + Loki + Grafana)

Runs **separately** from the main app. Your API stays on the host; this stack runs in Docker.

## Start

```powershell
# API must be running on host port 8000
cd "D:\NTC Chatbot"
docker compose -f docker-compose.observability.yml up -d
```

## URLs

| Service | URL | Login |
|---------|-----|-------|
| Grafana | http://localhost:3000 | admin / admin |
| Prometheus | http://localhost:9090 | — |
| Loki | http://localhost:3100 | — |

## What gets collected

- **Prometheus** — HTTP metrics, chat counters, RAG latency from `/api/v1/monitoring/metrics`
- **Loki** — JSON logs from `backend/logs/ntc.log` (written automatically)
- **Grafana** — pre-provisioned dashboard **NTC AI Assistant Overview**

## Redis context

Chat multi-turn context is stored in Redis (`ntc:ctx:*` keys). Ensure Redis is running:

```powershell
redis-cli ping
```

## Stop

```powershell
docker compose -f docker-compose.observability.yml down
```
