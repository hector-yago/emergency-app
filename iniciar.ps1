# Arranca Emergency App en local (Windows) y la abre en Edge como aplicación.
# Uso: powershell -ExecutionPolicy Bypass -File .\iniciar.ps1 [-Puerto 4300] [-Reconstruir]
param([int]$Puerto = 4300, [switch]$Reconstruir)

$app = Join-Path $PSScriptRoot 'app'
$dist = Join-Path $app 'dist\app\browser\index.html'

if ($Reconstruir -or -not (Test-Path $dist)) {
    Push-Location $app
    try {
        if (-not (Test-Path 'node_modules')) { npm ci; if ($LASTEXITCODE -ne 0) { throw 'npm ci falló' } }
        npm run build; if ($LASTEXITCODE -ne 0) { throw 'La compilación falló' }
    } finally { Pop-Location }
}

$edge = @("${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe", "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe") |
    Where-Object { Test-Path $_ } | Select-Object -First 1
$url = "http://localhost:$Puerto/"

$server = Start-Process node -ArgumentList "`"$app\scripts\serve.mjs`"", $Puerto -PassThru -WindowStyle Hidden
Start-Sleep -Seconds 1
if ($edge) { Start-Process $edge -ArgumentList "--app=$url" } else { Start-Process $url }
Write-Host "Emergency App en $url (servidor PID $($server.Id)). Pulsa Intro para parar el servidor."
[void](Read-Host)
Stop-Process -Id $server.Id -ErrorAction SilentlyContinue
