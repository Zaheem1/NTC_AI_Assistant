# Check all local services (no Docker)
Write-Host "=== NTC Local Service Check ===" -ForegroundColor Cyan

function Test-Port($name, $host, $port) {
    try {
        $tcp = New-Object System.Net.Sockets.TcpClient
        $tcp.Connect($host, $port)
        $ok = $tcp.Connected
        $tcp.Close()
        if ($ok) { Write-Host "[OK]   $name ($host`:$port)" -ForegroundColor Green }
        else { Write-Host "[FAIL] $name ($host`:$port)" -ForegroundColor Red }
    } catch {
        Write-Host "[FAIL] $name ($host`:$port) - not running" -ForegroundColor Red
    }
}

Test-Port "PostgreSQL" "127.0.0.1" 5432
Test-Port "Redis" "127.0.0.1" 6379
Test-Port "Qdrant" "127.0.0.1" 6333
Test-Port "Ollama" "127.0.0.1" 11434
Test-Port "API" "127.0.0.1" 8000
Test-Port "UI (Vite)" "127.0.0.1" 5173

Write-Host ""
try {
    $h = Invoke-RestMethod -Uri "http://127.0.0.1:8000/api/v1/healthz" -TimeoutSec 3
    Write-Host "[OK]   API health: $($h.status)" -ForegroundColor Green
} catch {
    Write-Host "[FAIL] API health endpoint — run scripts\start-backend.ps1" -ForegroundColor Red
}

Write-Host ""
Write-Host "If UI is blank: open http://localhost:5173 (Home page)" -ForegroundColor Yellow
Write-Host "Then: Sign in -> demo / demo -> Chat" -ForegroundColor Yellow
