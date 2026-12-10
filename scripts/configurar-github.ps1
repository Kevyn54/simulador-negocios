# Configura GitHub para el proyecto simulador-negocios (ejecutar una sola vez).
# Uso, desde la carpeta del proyecto en la terminal de Antigravity:
#   powershell -ExecutionPolicy Bypass -File scripts\configurar-github.ps1
$ErrorActionPreference = 'Continue'
Set-Location (Split-Path $PSScriptRoot -Parent)
function Fallo($msg) { Write-Host "`nERROR: $msg" -ForegroundColor Red; exit 1 }

Write-Host "`n[1/5] Herramienta GitHub CLI (gh)" -ForegroundColor Cyan
if (-not (Get-Command gh -ErrorAction SilentlyContinue)) {
    $env:Path += ";$env:ProgramFiles\GitHub CLI"
}
if (-not (Get-Command gh -ErrorAction SilentlyContinue)) {
    winget install --id GitHub.cli -e --source winget --accept-source-agreements --accept-package-agreements
    $env:Path += ";$env:ProgramFiles\GitHub CLI"
}
gh --version

Write-Host "`n[2/5] Inicio de sesion en GitHub (se abrira el navegador; copia el codigo que aparece aqui)" -ForegroundColor Cyan
gh auth status *> $null
if ($LASTEXITCODE -ne 0) { gh auth login --hostname github.com --git-protocol https --web }
gh auth status *> $null
if ($LASTEXITCODE -ne 0) { Fallo "No se completo el inicio de sesion en GitHub. Vuelve a ejecutar el script." }
gh auth setup-git
Write-Host ("Conectado como: " + (gh api user --jq .login)) -ForegroundColor Green

Write-Host "`n[3/5] Commit de los cambios pendientes" -ForegroundColor Cyan
git add -A
git diff --cached --quiet
if ($LASTEXITCODE -ne 0) { git commit -m "Semana 2: continuacion del proyecto MIES-ESPOCH, paleta de colores y tracker en GitHub" }
git branch -M main

Write-Host "`n[4/5] Repositorio PRIVADO en GitHub + ramas main y develop" -ForegroundColor Cyan
git remote get-url origin *> $null
if ($LASTEXITCODE -ne 0) {
    gh repo create simulador-negocios --private --source . --remote origin --push --description "Simulador de Negocios - Centro de Emprendimiento MIES-ESPOCH (practicas de servicio comunitario)"
    if ($LASTEXITCODE -ne 0) { Fallo "No se pudo crear el repositorio." }
} else {
    git push -u origin main
}
git show-ref --verify --quiet refs/heads/develop
if ($LASTEXITCODE -ne 0) { git checkout -b develop } else { git checkout develop }
git push -u origin develop

Write-Host "`n[5/5] Etiquetas de los tickets (skills de mattpocock)" -ForegroundColor Cyan
$labels = [ordered]@{
  'needs-triage'       = 'FBCA04'
  'needs-info'         = 'D4C5F9'
  'ready-for-agent'    = '0E8A16'
  'ready-for-human'    = '1D76DB'
  'wontfix'            = 'FFFFFF'
  'modulo:inventario'  = 'E09A4A'
  'modulo:ventas'      = '3B2A7A'
  'modulo:compras'     = '6B4FA0'
  'modulo:facturacion' = 'C0392B'
}
foreach ($k in $labels.Keys) { gh label create $k --color $labels[$k] --force *> $null; Write-Host "  etiqueta $k" }

Write-Host "`nListo. Repositorio:" -ForegroundColor Green
gh repo view --json url --jq .url
git branch -a
