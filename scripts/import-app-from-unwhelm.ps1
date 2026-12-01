# Copy UnwhelmNet20/orbit-proposals into OrbitProposals/app (excludes node_modules and build output).
$ErrorActionPreference = "Stop"
$here = Split-Path -Parent $PSScriptRoot
$source = Join-Path (Split-Path -Parent $here) "UnwhelmNet20\orbit-proposals"
$dest = Join-Path $here "app"

if (-not (Test-Path $source)) {
  Write-Error "Source not found: $source — clone UnwhelmNet20 next to OrbitProposals."
}

if (Test-Path $dest) {
  Write-Host "Removing existing app/ ..."
  Remove-Item -Recurse -Force $dest
}

$excludeDirs = @("node_modules", "dist", "dist-api", ".git", ".github")
robocopy $source $dest /E /XD $excludeDirs /NFL /NDL /NJH /NJS /nc /ns /np | Out-Null
if ($LASTEXITCODE -ge 8) { throw "robocopy failed with exit $LASTEXITCODE" }

$readme = @"
# App tree

Imported from ``UnwhelmNet20/orbit-proposals`` via ``npm run import-app``.

Do not edit product code only in UnwhelmNet20/orbit-proposals long term — OrbitProposals/app is the product canonical tree once migration is done.
"@
Set-Content -Path (Join-Path $dest "IMPORTED.md") -Value $readme -Encoding utf8
Write-Host "Imported app to $dest"
Write-Host "Next: cd app; cp .env.example .env; npm install; npm run build:all"