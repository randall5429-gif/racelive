@echo off
setlocal
cd /d "%~dp0"

echo ====================================
echo  RSTC TOTE LISTENER - NO-CLOSE
echo  Folder: %cd%
echo  Port: 5002
echo ====================================
echo.
echo This starts dry-run mode. It will not update graphics yet.
echo.

powershell.exe -NoExit -NoProfile -ExecutionPolicy Bypass -Command "try { Start-Transcript -Path '.\data\tote_startup_debug.log' -Append | Out-Null; Unblock-File -Path '.\start_tote_listener.ps1' -ErrorAction SilentlyContinue; & '.\start_tote_listener.ps1' -Port 5002 } catch { Write-Host 'TOTE LISTENER WRAPPER FAILED' -ForegroundColor Red; Write-Host $_.Exception.Message -ForegroundColor Red }"

echo.
echo PowerShell closed. Check data\tote_startup_debug.log if an error was shown.
pause
