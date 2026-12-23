$ErrorActionPreference = 'Stop'
$root = Join-Path $HOME '.cache\codex-runtimes\codex-primary-runtime\dependencies\node'
$paths = foreach ($folder in @($env:CODEX_NODE_ROOT, $root)) {
    if ($folder) {
        Join-Path $folder 'bin\node.exe'
        Join-Path $folder 'node.exe'
    }
}
$paths = @($paths) + @(Get-Command node.exe -CommandType Application -All -ErrorAction SilentlyContinue | ForEach-Object { $_.Source })
$entry = Join-Path $PSScriptRoot 'run.mjs'
foreach ($bin in ($paths | Select-Object -Unique)) {
    if (!(Test-Path -LiteralPath $bin -PathType Leaf)) { continue }
    & $bin -e 'process.exit(parseInt(process.versions.node,10)>=20?0:1)'
    if ($LASTEXITCODE -eq 0) {
        & $bin $entry @args
        exit $LASTEXITCODE
    }
}
[Console]::Error.WriteLine('Node 20+ required. Load the Codex workspace runtime and run scripts/run.mjs with its node.exe.')
exit 2
