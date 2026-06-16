# Quick check: Postgres, Qdrant, Ollama, API
Write-Host "=== Port check ===" -ForegroundColor Cyan
netstat -an | findstr "5432 6333 11434 8000"

Write-Host "`n=== Qdrant ===" -ForegroundColor Cyan
try {
    Invoke-RestMethod -Uri "http://127.0.0.1:6333/" -TimeoutSec 5 | Out-Null
    Write-Host "OK - Qdrant reachable" -ForegroundColor Green
} catch {
    Write-Host "FAIL - Qdrant not reachable on :6333" -ForegroundColor Red
}

Write-Host "`n=== Ollama ===" -ForegroundColor Cyan
try {
    $tags = Invoke-RestMethod -Uri "http://127.0.0.1:11434/api/tags" -TimeoutSec 5
    Write-Host "OK - Ollama running. Models:" ($tags.models.name -join ", ")
} catch {
    Write-Host "FAIL - Ollama not reachable on :11434" -ForegroundColor Red
}

Write-Host "`n=== API DB health ===" -ForegroundColor Cyan
try {
    $h = Invoke-RestMethod -Uri "http://127.0.0.1:8000/api/v1/healthz/db" -TimeoutSec 15
    Write-Host ($h | ConvertTo-Json -Compress)
} catch {
    Write-Host "FAIL - API not running or DB check failed. Start: cd backend; uvicorn app.main:app --reload" -ForegroundColor Red
}

Write-Host "`n=== Postgres TCP (psql) ===" -ForegroundColor Cyan
Write-Host 'Run: psql -h 127.0.0.1 -p 5432 -U ntc -d ntc -c "SELECT 1"'
Write-Host "If this hangs, Postgres is NOT accepting TCP — fix postgresql.conf + pg_hba.conf"
