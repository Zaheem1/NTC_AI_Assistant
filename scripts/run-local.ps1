# NTC AI Assistant — local backend starter (Windows, no Docker)
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$backend = Join-Path $root "backend"

Set-Location $backend

if (-not (Test-Path ".env")) {
    Copy-Item ".env.example" ".env"
    Write-Host "Created backend/.env from .env.example — edit DATABASE_URL if needed."
}

if (-not (Test-Path ".venv")) {
    Write-Host "Creating Python virtual environment..."
    python -m venv .venv
}

Write-Host "Activating venv and installing dependencies..."
& ".\.venv\Scripts\Activate.ps1"
python -m pip install --upgrade pip
pip install -r requirements.txt

New-Item -ItemType Directory -Force -Path "uploads" | Out-Null

Write-Host "Running database migrations..."
alembic upgrade head

Write-Host ""
Write-Host "Starting API at http://127.0.0.1:8000"
Write-Host "In another terminal run: npm install && npm run dev"
Write-Host ""

uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
