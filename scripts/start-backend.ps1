# Start NTC API locally (NO Docker)
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$backend = Join-Path $root "backend"

Write-Host "=== NTC Backend (local, no Docker) ===" -ForegroundColor Cyan
Set-Location $backend

if (-not (Test-Path ".env")) {
    Copy-Item ".env.example" ".env"
    Write-Host "Created backend/.env"
}

# If Postgres TCP fails, use SQLite automatically for first run
if (-not (Test-Path ".venv")) {
    Write-Host "Creating Python venv..."
    python -m venv .venv
}

& ".\.venv\Scripts\Activate.ps1"
pip install -q -r requirements.txt

New-Item -ItemType Directory -Force -Path "uploads", "logs" | Out-Null

Write-Host "Testing Postgres TCP on 127.0.0.1:5432 ..."
$pgOk = $false
try {
    $tcp = New-Object System.Net.Sockets.TcpClient
    $tcp.Connect("127.0.0.1", 5432)
    $pgOk = $tcp.Connected
    $tcp.Close()
} catch { $pgOk = $false }

if (-not $pgOk) {
    Write-Host "Postgres TCP not reachable — switching to SQLite (backend/.env)" -ForegroundColor Yellow
    $envContent = Get-Content ".env" -Raw
    $envContent = $envContent -replace '(?m)^DATABASE_URL=.*', '# DATABASE_URL=postgresql+psycopg://ntc:ntc@127.0.0.1:5432/ntc'
    if ($envContent -notmatch 'sqlite:///./ntc.db') {
        $envContent += "`nDATABASE_URL=sqlite:///./ntc.db`n"
    }
    Set-Content ".env" $envContent.TrimEnd()
    $env:DATABASE_URL = "sqlite:///./ntc.db"
}

Write-Host "Running migrations..."
alembic upgrade head

Write-Host ""
Write-Host "API starting: http://127.0.0.1:8000" -ForegroundColor Green
Write-Host "Docs:         http://127.0.0.1:8000/docs"
Write-Host "In another terminal: npm run dev" -ForegroundColor Yellow
Write-Host ""

uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
