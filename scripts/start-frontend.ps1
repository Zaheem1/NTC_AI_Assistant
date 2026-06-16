# Start NTC React UI
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

Write-Host "=== NTC Frontend ===" -ForegroundColor Cyan

if (-not (Test-Path "node_modules")) {
    Write-Host "Installing npm packages..."
    npm install
}

Write-Host "UI starting: http://localhost:5173" -ForegroundColor Green
Write-Host "Open Home page first, then Sign in (demo/demo)" -ForegroundColor Yellow
npm run dev
