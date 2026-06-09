param(
  [switch]$Apply,
  [int]$Port = 5002
)

$ErrorActionPreference = "Stop"

function Wait-BeforeExit {
  Write-Host ""
  Read-Host "Press Enter to close this window"
}

try {
  $root = Split-Path -Parent $MyInvocation.MyCommand.Path
  Set-Location $root

  $python = Join-Path $root ".venv\Scripts\python.exe"
  if (-not (Test-Path $python)) {
    $pythonCmd = Get-Command python -ErrorAction SilentlyContinue
    if ($pythonCmd) {
      $python = "python"
    } else {
      $pyCmd = Get-Command py -ErrorAction SilentlyContinue
      if ($pyCmd) {
        $python = "py"
      } else {
        Write-Host "Python is not installed or not in PATH." -ForegroundColor Red
        Write-Host "Run start_server.ps1 first, or install Python 3 with PATH enabled."
        Wait-BeforeExit
        exit 1
      }
    }
  }

  Write-Host "Starting RSTC tote SDL listener on port $Port..."
  if ($Apply) {
    Write-Host "Apply mode: parsed tote data will update graphics CSVs."
    if ($python -eq "py") {
      & py -3 "tools\tote_listener.py" --host 0.0.0.0 --port $Port --server "http://127.0.0.1:8000" --apply
    } else {
      & $python "tools\tote_listener.py" --host 0.0.0.0 --port $Port --server "http://127.0.0.1:8000" --apply
    }
  } else {
    Write-Host "Dry-run mode. Run .\start_tote_listener.ps1 -Port $Port -Apply when ready to update graphics."
    if ($python -eq "py") {
      & py -3 "tools\tote_listener.py" --host 0.0.0.0 --port $Port --server "http://127.0.0.1:8000"
    } else {
      & $python "tools\tote_listener.py" --host 0.0.0.0 --port $Port --server "http://127.0.0.1:8000"
    }
  }
} catch {
  Write-Host ""
  Write-Host "TOTE LISTENER START FAILED" -ForegroundColor Red
  Write-Host $_.Exception.Message -ForegroundColor Red
  Wait-BeforeExit
  exit 1
}
