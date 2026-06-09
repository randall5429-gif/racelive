# ===============================
# RSTC Live - Portable Server Start
# ===============================

$ErrorActionPreference = "Stop"

function Wait-BeforeExit {
    Write-Host ""
    Read-Host "Press Enter to close this window"
}

function Test-VenvPython {
    param([string]$Path)

    if (!(Test-Path $Path)) {
        return $false
    }

    & $Path -c "import sys; print(sys.executable)" | Out-Null
    return ($LASTEXITCODE -eq 0)
}

function Get-UsableSystemPython {
    $candidatePaths = @(
        (Join-Path $env:LocalAppData "Programs\Python\Python314\python.exe"),
        (Join-Path $env:LocalAppData "Programs\Python\Python313\python.exe"),
        (Join-Path $env:ProgramFiles "Python314\python.exe"),
        (Join-Path $env:ProgramFiles "Python313\python.exe")
    )

    foreach ($candidate in $candidatePaths) {
        if ($candidate -and (Test-Path $candidate)) {
            & $candidate -c "import sys; print(sys.executable)" | Out-Null
            if ($LASTEXITCODE -eq 0) {
                return $candidate
            }
        }
    }

    $localPythonRoot = Join-Path $env:LocalAppData "Programs\Python"
    if (Test-Path $localPythonRoot) {
        $found = Get-ChildItem -Path $localPythonRoot -Recurse -Filter python.exe -ErrorAction SilentlyContinue |
            Select-Object -First 1
        if ($found) {
            & $found.FullName -c "import sys; print(sys.executable)" | Out-Null
            if ($LASTEXITCODE -eq 0) {
                return $found.FullName
            }
        }
    }

    $pythonCmd = Get-Command python -ErrorAction SilentlyContinue
    if ($pythonCmd) {
        & python -c "import sys; print(sys.executable)" | Out-Null
        if ($LASTEXITCODE -eq 0) {
            return "python"
        }
    }

    $pyCmd = Get-Command py -ErrorAction SilentlyContinue
    if ($pyCmd) {
        & py -3 -c "import sys; print(sys.executable)" | Out-Null
        if ($LASTEXITCODE -eq 0) {
            return "py"
        }
    }

    return $null
}

try {
    # Always run from this script's folder (portable)
    Set-Location -Path $PSScriptRoot

    Write-Host ""
    Write-Host "====================================" -ForegroundColor Cyan
    Write-Host " RSTC LIVE - LOCAL SERVER STARTING" -ForegroundColor Cyan
    Write-Host " Folder: $PSScriptRoot"
    Write-Host "====================================" -ForegroundColor Cyan
    Write-Host ""

    # ---- Python check ----
    $SystemPython = Get-UsableSystemPython

    if (-not $SystemPython) {
        Write-Host "Python is not installed or the Microsoft Store python alias is intercepting it." -ForegroundColor Red
        Write-Host "Install Python 3 from python.org and tick 'Add python.exe to PATH'."
        Write-Host "If Python is already installed, disable the Store aliases for python.exe and python3.exe."
        Wait-BeforeExit
        exit 1
    }

    # ---- Create venv if missing ----
    if (!(Test-Path ".\.venv\Scripts\python.exe")) {
        Write-Host "Creating virtual environment (.venv)..." -ForegroundColor Yellow
        if ($SystemPython -eq "py") {
            & py -3 -m venv .venv
        } else {
            & $SystemPython -m venv .venv
        }
    }

    # ---- Rebuild copied venv if invalid on this machine ----
    $VenvPython = ".\.venv\Scripts\python.exe"
    $venvHealthy = Test-VenvPython $VenvPython

    if (-not $venvHealthy) {
        Write-Host "Existing .venv is not usable on this PC. Rebuilding..." -ForegroundColor Yellow
        if (Test-Path ".\.venv") {
            Remove-Item -Recurse -Force ".\.venv"
        }
        if ($SystemPython -eq "py") {
            & py -3 -m venv .venv
        } else {
            & $SystemPython -m venv .venv
        }
        if (-not (Test-VenvPython $VenvPython)) {
            throw "Could not create a usable Python virtual environment. Install Python 3 and tick 'Add python.exe to PATH'."
        }
    }

    # ---- Install dependencies only if missing ----
    & $VenvPython -c "import flask" | Out-Null
    $depsHealthy = ($LASTEXITCODE -eq 0)

    if ($depsHealthy) {
        Write-Host "Python requirements already installed." -ForegroundColor Green
    } else {
        Write-Host "Installing Python requirements..." -ForegroundColor Yellow
        if (Test-Path ".\requirements.txt") {
            & $VenvPython -m pip install -r requirements.txt
        } else {
            & $VenvPython -m pip install flask
        }
        if ($LASTEXITCODE -ne 0) {
            throw "Python requirements install failed."
        }
    }

    # ---- Start server ----
    Write-Host ""
    Write-Host "Server running at http://127.0.0.1:8000" -ForegroundColor Green
    Write-Host "   Panel:    http://127.0.0.1:8000/panel"
    Write-Host "   RaceCard: http://127.0.0.1:8000/racecard"
    Write-Host ""

    & $VenvPython ".\server\app.py"
    if ($LASTEXITCODE -ne 0) {
        throw "Server exited with code $LASTEXITCODE."
    }
} catch {
    Write-Host ""
    Write-Host "SERVER START FAILED" -ForegroundColor Red
    Write-Host $_.Exception.Message -ForegroundColor Red
    Wait-BeforeExit
    exit 1
}
