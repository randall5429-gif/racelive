@echo off
setlocal
cd /d "%~dp0"

echo ====================================
echo  RSTC LIVE - STARTING SERVER
echo  Folder: %cd%
echo ====================================
echo.

REM --- Check Python ---
where python >nul 2>nul
if errorlevel 1 (
  echo ERROR: Python is not installed or not in PATH.
  echo Download from: https://www.python.org/downloads/
  pause
  exit /b 1
)

REM --- Create venv if missing ---
if not exist ".venv\Scripts\python.exe" (
  echo Creating virtual environment .venv...
  python -m venv .venv
)

REM --- Rebuild copied venv if invalid on this machine ---
".venv\Scripts\python.exe" -c "import sys" >nul 2>nul
if errorlevel 1 (
  echo Existing .venv is not usable on this PC. Rebuilding...
  rmdir /s /q ".venv"
  python -m venv .venv
)

REM --- Install dependencies ---
".venv\Scripts\python.exe" -m pip install --upgrade pip >nul
if exist "requirements.txt" (
  ".venv\Scripts\python.exe" -m pip install -r requirements.txt
) else (
  ".venv\Scripts\python.exe" -m pip install flask
)

echo.
echo Server running at http://127.0.0.1:8000
echo    Panel:    http://127.0.0.1:8000/panel
echo    RaceCard: http://127.0.0.1:8000/racecard
echo.

REM --- Start server ---
".venv\Scripts\python.exe" "server\app.py"

pause
