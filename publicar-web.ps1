# Publica SOLO la app compilada en la rama gh-pages del repositorio origin (GitHub Pages).
# El codigo fuente, los documentos y los datos personales NO se suben: se publica unicamente
# el contenido compilado de app\dist-pages\browser.
#
# Uso: powershell -ExecutionPolicy Bypass -File .\publicar-web.ps1 [-SoloCompilar]
param([switch]$SoloCompilar)

$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
$app = Join-Path $root 'app'
$url = (git -C $root remote get-url origin).Trim()
if ($url -notmatch 'github\.com[/:](?<owner>[^/]+)/(?<repo>[^/.]+?)(\.git)?$') { throw "No reconozco la URL de origin: $url" }
$owner = $Matches['owner']
$repo = $Matches['repo']
$rama = 'gh-pages'

# 1) Compilar con la ruta base del sitio (https://<usuario>.github.io/<repo>/)
Push-Location $app
try {
    if (-not (Test-Path 'node_modules')) { npm ci; if ($LASTEXITCODE -ne 0) { throw 'npm ci fallo' } }
    npm run version:sync
    if ($LASTEXITCODE -ne 0) { throw 'version:sync fallo' }
    npx ng build --base-href "/$repo/" --output-path dist-pages
    if ($LASTEXITCODE -ne 0) { throw 'La compilacion fallo' }
} finally { Pop-Location }

$salida = Join-Path $app 'dist-pages\browser'
if (-not (Test-Path (Join-Path $salida 'index.html'))) { throw "No encuentro $salida\index.html" }
Write-Host "Compilado en $salida"

# 1b) Controles de seguridad antes de entregar: dependencias y escaner de secretos
Push-Location $app
try {
    npm audit --audit-level=high
    if ($LASTEXITCODE -ne 0) { throw 'npm audit encontro vulnerabilidades altas o criticas' }
} finally { Pop-Location }
if (Get-Command gitleaks -ErrorAction SilentlyContinue) {
    gitleaks detect --no-git --source $salida --redact --exit-code 1
    if ($LASTEXITCODE -ne 0) { throw 'gitleaks encontro secretos en la web compilada' }
} else {
    # Sin gitleaks: busqueda basica de patrones de secretos en lo que se va a publicar
    $patron = 'AKIA[0-9A-Z]{16}|ghp_[A-Za-z0-9]{36}|github_pat_[A-Za-z0-9_]{50,}|sk-[A-Za-z0-9]{32,}|-----BEGIN [A-Z ]*PRIVATE KEY-----|xox[baprs]-[A-Za-z0-9-]{10,}'
    $hallazgos = Get-ChildItem -Path $salida -Recurse -File | Select-String -Pattern $patron -List
    if ($hallazgos) { throw ('Posibles secretos en: ' + (($hallazgos | ForEach-Object Path) -join ', ')) }
    Write-Warning 'gitleaks no instalado: se uso la busqueda basica de patrones.'
}
if ($SoloCompilar) { return }

# 2) Repositorio temporal solo con la web compilada (no toca tu repositorio de trabajo)
$tmp = Join-Path $env:TEMP ('pages-' + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $tmp | Out-Null
try {
    Copy-Item -Path (Join-Path $salida '*') -Destination $tmp -Recurse
    New-Item -ItemType File -Path (Join-Path $tmp '.nojekyll') | Out-Null
    git -C $tmp init -q -b $rama
    git -C $tmp add -A
    # Identidad publica (noreply): no se publica tu correo personal.
    git -C $tmp -c "user.name=$owner" -c "user.email=$owner@users.noreply.github.com" commit -q -m 'Publicar web compilada'
    git -C $tmp push --force $url "${rama}:${rama}"
    if ($LASTEXITCODE -ne 0) { throw 'El push fallo' }
} finally {
    Remove-Item -Recurse -Force $tmp -ErrorAction SilentlyContinue
}
Write-Host "Publicado en la rama $rama. Cuando Pages este activado: https://$owner.github.io/$repo/"
