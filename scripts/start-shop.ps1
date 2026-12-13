# Starts the shop (React). Run from anywhere:  .\scripts\start-shop.ps1
$ErrorActionPreference = 'Stop'
$app = Join-Path (Split-Path -Parent $PSScriptRoot) 'wigstore-frontend'
if (-not (Test-Path (Join-Path $app 'package.json'))) {
    Write-Host "Could not find $app\package.json" -ForegroundColor Red; exit 1
}
Set-Location $app
if (-not (Test-Path 'node_modules')) { Write-Host 'First run: installing packages...'; npm install }
Write-Host 'Shop will open at http://localhost:5173  (the backend must be running)' -ForegroundColor Cyan
npm run dev
