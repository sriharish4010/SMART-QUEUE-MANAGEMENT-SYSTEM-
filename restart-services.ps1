# Restart Services Script for Smart Queue Management System
# Run this as Administrator

Write-Host "=== Smart Queue Management - Service Restart ===" -ForegroundColor Cyan
Write-Host ""

# Stop old server process
Write-Host "1. Stopping old server process..." -ForegroundColor Yellow
$proc = Get-NetTCPConnection -LocalPort 5000 -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess | Select-Object -Unique | Where-Object { $_ -ne 0 -and $_ -ne 4 }
if ($proc) {
    Stop-Process -Id $proc -Force -ErrorAction SilentlyContinue
    Write-Host "   [OK] Stopped server (PID: $proc)" -ForegroundColor Green
    Start-Sleep -Seconds 2
} else {
    Write-Host "   [INFO] No server running" -ForegroundColor Gray
}

# Start MongoDB
Write-Host ""
Write-Host "2. Starting MongoDB service..." -ForegroundColor Yellow
try {
    Start-Service MongoDB -ErrorAction Stop
    Start-Sleep -Seconds 3
    $mongoStatus = Get-Service MongoDB
    if ($mongoStatus.Status -eq 'Running') {
        Write-Host "   [OK] MongoDB is running" -ForegroundColor Green
    } else {
        Write-Host "   [ERROR] MongoDB failed to start" -ForegroundColor Red
        Write-Host "   Status: $($mongoStatus.Status)" -ForegroundColor Red
    }
} catch {
    Write-Host "   [ERROR] Failed to start MongoDB: $($_.Exception.Message)" -ForegroundColor Red
    Write-Host "   [WARNING] Please run this script as Administrator" -ForegroundColor Yellow
}

# Start Server
Write-Host ""
Write-Host "3. Starting Node.js server..." -ForegroundColor Yellow
cd d:\SQM3\server
Start-Process powershell -ArgumentList "-NoExit", "-Command", "node server.js" -WorkingDirectory "d:\SQM3\server"
Start-Sleep -Seconds 3

$serverProc = Get-NetTCPConnection -LocalPort 5000 -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess | Select-Object -Unique -First 1
if ($serverProc) {
    Write-Host "   [OK] Server started successfully (PID: $serverProc)" -ForegroundColor Green
} else {
    Write-Host "   [ERROR] Server failed to start" -ForegroundColor Red
}

Write-Host ""
Write-Host "=== Services Status ===" -ForegroundColor Cyan
Write-Host "MongoDB: " -NoNewline
Get-Service MongoDB | Select-Object Status, DisplayName | Format-Table -AutoSize
Write-Host "Server: " -NoNewline
if (Get-NetTCPConnection -LocalPort 5000 -ErrorAction SilentlyContinue) {
    Write-Host "Running on port 5000 [OK]" -ForegroundColor Green
} else {
    Write-Host "Not running [ERROR]" -ForegroundColor Red
}

Write-Host ""
Write-Host "[OK] Script completed!" -ForegroundColor Green
Write-Host "Navigate to: http://localhost:5176/admin/login" -ForegroundColor Cyan
