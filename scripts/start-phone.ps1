# Runs the whole shop so a PHONE on the same Wi-Fi can use it, with this computer as the server.
# Run from anywhere:  .\scripts\start-phone.ps1
# It finds this computer's Wi-Fi address, tells the backend and the shop about it, starts the shop in a
# new window, then starts the backend in this window. Nothing secret is written to disk.

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot

# 1. this computer's address on the network that has internet (the Wi-Fi / router)
$cfg = Get-NetIPConfiguration | Where-Object { $_.IPv4DefaultGateway -and $_.NetAdapter.Status -eq 'Up' } | Select-Object -First 1
if (-not $cfg) { Write-Host 'No network connection found. Connect to Wi-Fi first.' -ForegroundColor Red; exit 1 }
$ip = $cfg.IPv4Address.IPAddress
Write-Host "This computer's address: $ip" -ForegroundColor Cyan

# 2. the backend: allow the shop at that address, and build photo links with it
$env:APP_BASE_URL     = "http://${ip}:8090"
$env:APP_CORS_ORIGINS = "http://localhost:5173,http://${ip}:5173"

# 3. the shop: talk to the backend at that address (the .local file is never pushed to GitHub)
Set-Content -Path (Join-Path $root 'wigstore-frontend\.env.local') -Value "VITE_API_URL=http://${ip}:8090"

# 4. start the shop in its own window, visible to the network (--host)
$shopDir = Join-Path $root 'wigstore-frontend'
Start-Process powershell -ArgumentList '-NoExit', '-Command', "Set-Location '$shopDir'; if (-not (Test-Path node_modules)) { npm install }; npm run dev -- --host"

Write-Host ''
Write-Host "On the phone (same Wi-Fi), open:  http://${ip}:5173" -ForegroundColor Green
Write-Host ''

# 5. the backend (asks for the MySQL password) in this window
& (Join-Path $PSScriptRoot 'start-backend.ps1')
