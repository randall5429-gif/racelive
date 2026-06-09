@echo off
setlocal

for %%I in ("%~dp0..") do set "ROOT=%%~fI"
set "SCRIPT=%ROOT%\tools\import_lt_prepped.py"
set "VENV_PY=%ROOT%\.venv\Scripts\python.exe"

echo.
echo === LT Prepped Import ===
if not "%~1"=="" (
  set "XLSX=%~1"
) else (
  echo Drag and drop the XLSX file onto this window, then press Enter.
  echo Tip: you can also drag the XLSX onto this .bat file directly.
  set /p XLSX=
)

if "%XLSX%"=="" (
  echo No file provided. Exiting.
  pause
  goto :eof
)

rem remove quotes if user dragged file
set "XLSX=%XLSX:"=%"
echo Using file: %XLSX%

if not exist "%SCRIPT%" (
  echo Import script not found:
  echo %SCRIPT%
  pause
  goto :eof
)

cd /d "%ROOT%"

if exist "%VENV_PY%" (
  "%VENV_PY%" -c "import sys" >nul 2>&1
  if errorlevel 1 (
    echo Existing .venv is not usable on this PC. Rebuilding...
    rmdir /s /q "%ROOT%\.venv"
  )
)

if not exist "%VENV_PY%" (
  call :find_system_python
  if errorlevel 1 (
    echo Python not found. Please install Python 3 and retry.
    pause
    goto :eof
  )

  echo Creating virtual environment in:
  echo %ROOT%\.venv
  "%BOOTSTRAP_CMD%" %BOOTSTRAP_ARG% -m venv "%ROOT%\.venv"
  if errorlevel 1 (
    echo Failed to create .venv.
    pause
    goto :eof
  )
)

echo Ensuring importer dependencies are installed...
"%VENV_PY%" -m pip install --upgrade pip >nul
"%VENV_PY%" -c "import pandas, openpyxl" >nul 2>&1
if errorlevel 1 (
  "%VENV_PY%" -m pip install pandas openpyxl
  if errorlevel 1 (
    echo Failed to install importer dependencies.
    pause
    goto :eof
  )
)

"%VENV_PY%" "%SCRIPT%" "%XLSX%"
set "IMPORT_EXIT=%errorlevel%"

echo.
if not "%IMPORT_EXIT%"=="0" (
  echo Script failed (errorlevel %IMPORT_EXIT%).
  pause
  goto :eof
)

echo Done.
pause

goto :eof

:find_system_python
set "BOOTSTRAP_CMD="
set "BOOTSTRAP_ARG="

where py >nul 2>&1
if not errorlevel 1 (
  set "BOOTSTRAP_CMD=py"
  set "BOOTSTRAP_ARG=-3"
  exit /b 0
)

where python >nul 2>&1
if not errorlevel 1 (
  set "BOOTSTRAP_CMD=python"
  exit /b 0
)

exit /b 1
