$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot
$python = Join-Path $PSScriptRoot '.venv\Scripts\python.exe'
$lock = [System.IO.File]::Open((Join-Path $PSScriptRoot 'data\.refresh-lock'),'OpenOrCreate','ReadWrite','None')
try {
    & $python 'pipeline\refresh.py'
    if ($LASTEXITCODE -ne 0) { throw "Refresh failed. See data/refresh.log." }
} finally { $lock.Dispose() }
