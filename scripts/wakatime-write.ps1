param(
    [Parameter(ValueFromRemainingArguments = $true)]
    [string[]]$Paths
)

$projectRoot = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..')).Path.TrimEnd('\')
$projectRootPrefix = $projectRoot + '\'

$cliCandidates = @()
if ($env:WAKATIME_CLI_LOCATION) {
    $cliCandidates += $env:WAKATIME_CLI_LOCATION
}

if ($env:USERPROFILE) {
    $cliCandidates += Join-Path $env:USERPROFILE '.wakatime\wakatime-cli-windows-amd64.exe'
    $cliCandidates += Join-Path $env:USERPROFILE '.wakatime\wakatime-cli.exe'
}

$cliCommand = Get-Command 'wakatime-cli' -ErrorAction SilentlyContinue
if ($cliCommand -and $cliCommand.Source) {
    $cliCandidates += $cliCommand.Source
}

$cliPath = $cliCandidates |
    Where-Object { $_ -and (Test-Path -LiteralPath $_ -PathType Leaf) } |
    Select-Object -First 1

if (-not $cliPath) {
    Write-Error 'WakaTime CLI was not found. Install the WakaTime WebStorm plugin or set WAKATIME_CLI_LOCATION.'
    exit 1
}

$seen = @{}
$failed = $false

foreach ($path in $Paths) {
    if ([string]::IsNullOrWhiteSpace($path)) {
        continue
    }

    try {
        $fullPath = [System.IO.Path]::GetFullPath($path)
    } catch {
        continue
    }

    if (-not $fullPath.StartsWith($projectRootPrefix, [System.StringComparison]::OrdinalIgnoreCase)) {
        continue
    }

    if (-not (Test-Path -LiteralPath $fullPath -PathType Leaf)) {
        continue
    }

    $relativePath = $fullPath.Substring($projectRootPrefix.Length).Replace('/', '\')
    if ($relativePath -match '(^|\\)(node_modules|\.next|\.git|\.idea|\.codex|\.awb|\.vercel|coverage|playwright-report|test-results|dist|build|out)(\\|$)') {
        continue
    }

    if ($relativePath -match '(^|\\)\.env([^\\]*)?$' -or
        $relativePath -match '(^|\\)(\.npmrc|\.pypirc|\.netrc)$' -or
        $relativePath -match '(^|\\)(secrets?|private|credentials)([^\\]*)?(\\|$)' -or
        $relativePath -match '(^|\\)([^\\]*\.(pem|key|p12|pfx|token|secret|secrets)|id_rsa[^\\]*|credentials?\.[^\\]+)$' -or
        $relativePath -match '(^|\\)(next-env\.d\.ts|tsconfig\.tsbuildinfo)$') {
        continue
    }

    if ($seen.ContainsKey($fullPath)) {
        continue
    }
    $seen[$fullPath] = $true

    & $cliPath '--entity' $fullPath '--write'
    if ($LASTEXITCODE -ne 0) {
        Write-Error "WakaTime failed to record a write heartbeat for '$relativePath' (exit code $LASTEXITCODE)."
        $failed = $true
    }
}

if ($failed) {
    exit 1
}