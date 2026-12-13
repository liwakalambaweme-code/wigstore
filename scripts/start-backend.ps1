# Starts the Lace Atelier backend. Run from anywhere:  .\scripts\start-backend.ps1
# Asks for the MySQL password (hidden). Nothing is saved to disk.

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot   # the folder that holds pom.xml

if (-not (Test-Path (Join-Path $root 'pom.xml'))) {
    Write-Host "Could not find pom.xml in $root" -ForegroundColor Red
    Write-Host "Keep the 'scripts' folder directly inside the backend folder (next to pom.xml)."
    exit 1
}
if (-not (Get-Command mvn -ErrorAction SilentlyContinue)) {
    Write-Host "Maven (mvn) was not found. Install it or fix your PATH, then try again." -ForegroundColor Red
    exit 1
}

# MySQL check (port 3306)
$mysql = Test-NetConnection -ComputerName 'localhost' -Port 3306 -WarningAction SilentlyContinue
if (-not $mysql.TcpTestSucceeded) {
    Write-Host "MySQL does not seem to be running on port 3306. Start the MySQL service first." -ForegroundColor Red
    exit 1
}

# DB password: use the one already set in this window, otherwise ask.
if (-not $env:DB_PASSWORD) {
    $secure = Read-Host 'MySQL password' -AsSecureString
    $env:DB_PASSWORD = [System.Net.NetworkCredential]::new('', $secure).Password
}

# JWT secret: use the one already set, otherwise make a random 48-character one.
if (-not $env:JWT_SECRET -or $env:JWT_SECRET.Length -lt 32) {
    $chars = (48..57) + (65..90) + (97..122)
    $env:JWT_SECRET = -join ($chars | Get-Random -Count 48 | ForEach-Object { [char]$_ })
    Write-Host 'Made a new JWT secret for this run (people logged in earlier will need to log in again).'
}

Set-Location $root
Write-Host "Starting the backend from $root ..." -ForegroundColor Cyan
mvn clean spring-boot:run
