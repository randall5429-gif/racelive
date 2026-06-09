@echo off
setlocal
cd /d "%~dp0"

echo ====================================
echo  RSTC LIVE - NO-CLOSE STARTER
echo  Folder: %cd%
echo ====================================
echo.
echo This window is designed to stay open so startup errors remain visible.
echo.

powershell.exe -NoExit -NoProfile -ExecutionPolicy Bypass -Command "try { Start-Transcript -Path '.\data\startup_debug.log' -Append | Out-Null; Unblock-File -Path '.\start_server.ps1' -ErrorAction SilentlyContinue; & '.\start_server.ps1' } catch { Write-Host 'STARTUP WRAPPER FAILED' -ForegroundColor Red; Write-Host $_.Exception.Message -ForegroundColor Red }"

echo.
echo PowerShell closed. Check data\startup_debug.log if an error was shown.
pause
