# Publica los tickets de docs/planificacion/tickets como issues de GitHub (sub-issues de #1).
# Uso: powershell -ExecutionPolicy Bypass -File scripts\publicar-tickets.ps1
$ErrorActionPreference = 'Continue'
Set-Location (Split-Path $PSScriptRoot -Parent)
$env:Path += ";$env:ProgramFiles\GitHub CLI"
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$repo = gh repo view --json nameWithOwner --jq .nameWithOwner
if (-not $repo) { Write-Host "ERROR: no se encontro el repositorio" -ForegroundColor Red; exit 1 }
Write-Host "Repositorio: $repo" -ForegroundColor Cyan
$tickets = Get-Content -Raw -Encoding UTF8 docs\planificacion\tickets\tickets.json | ConvertFrom-Json
$num = @{}
$parentId = gh api "repos/$repo/issues/1" --jq .id
foreach ($t in $tickets) {
    $body = Get-Content -Raw -Encoding UTF8 $t.file
    foreach ($b in $t.blockedBy) { $body = $body.Replace("{{$b}}", "#" + $num[$b]) }
    $tmp = [System.IO.Path]::GetTempFileName()
    [System.IO.File]::WriteAllText($tmp, $body, (New-Object System.Text.UTF8Encoding($false)))
    $ghArgs = @('issue','create','--title',$t.title,'--body-file',$tmp)
    foreach ($l in $t.labels) { $ghArgs += @('--label',$l) }
    $url = & gh @ghArgs
    Remove-Item $tmp
    if (-not $url) { Write-Host "ERROR creando: $($t.title)" -ForegroundColor Red; exit 1 }
    $n = ($url -split '/')[-1]
    $num[$t.key] = $n
    $id = gh api "repos/$repo/issues/$n" --jq .id
    gh api --method POST "repos/$repo/issues/1/sub_issues" -F "sub_issue_id=$id" *> $null
    foreach ($b in $t.blockedBy) {
        $bid = gh api "repos/$repo/issues/$($num[$b])" --jq .id
        gh api --method POST "repos/$repo/issues/$n/dependencies/blocked_by" -F "issue_id=$bid" *> $null
    }
    Write-Host ("#{0}  {1}" -f $n, $t.title) -ForegroundColor Green
}
Write-Host "`nListo. Ver los tickets en: https://github.com/$repo/issues" -ForegroundColor Cyan
