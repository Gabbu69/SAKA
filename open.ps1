param([switch]$NoBrowser)
$ErrorActionPreference='Stop'
Set-Location -LiteralPath $PSScriptRoot
$url = 'http://127.0.0.1:3163/'
function Test-SakaDashboard {
    try {
        $response = Invoke-WebRequest -UseBasicParsing -Uri $url -TimeoutSec 4
        if ($response.Content -match '<title>SAKA') { return $true }
    } catch { return $false }
    throw 'Port 3163 belongs to a different service.'
}
if (-not (Test-SakaDashboard)) {
    if (-not (Test-Path '.next/BUILD_ID')) {
        & npm.cmd run build
        if ($LASTEXITCODE -ne 0) { throw 'Build failed. See README.md for setup.' }
    }
    New-Item -ItemType Directory -Path .work -Force | Out-Null
    $node = (Get-Command node.exe).Source
    $server = Start-Process -FilePath $node -ArgumentList @('node_modules/next/dist/bin/next','start','-H','127.0.0.1','-p','3163') -WorkingDirectory $PSScriptRoot -WindowStyle Hidden -RedirectStandardOutput .work/server.log -RedirectStandardError .work/server-err.log -PassThru
    $server.Id | Set-Content .work/server.id
    Start-Sleep -Seconds 2
    if (-not (Test-SakaDashboard)) {throw 'Could not open SAKA. Check .work/server-err.log.'}
}
Write-Output $url
if (-not $NoBrowser) { Start-Process -FilePath $url -WindowStyle Hidden }
