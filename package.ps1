param(
    [string]$OutputPath
)

$ErrorActionPreference = 'Stop'
$repositoryRoot = $PSScriptRoot

if ([string]::IsNullOrWhiteSpace($OutputPath)) {
    $OutputPath = Join-Path $repositoryRoot 'dist\PokeTimer.zip'
}
elseif (-not [System.IO.Path]::IsPathRooted($OutputPath)) {
    $OutputPath = Join-Path $repositoryRoot $OutputPath
}

$manifestPath = Join-Path $repositoryRoot 'manifest.json'
if (-not (Test-Path -LiteralPath $manifestPath -PathType Leaf)) {
    throw "Could not find manifest.json at $manifestPath"
}

try {
    $manifest = Get-Content -LiteralPath $manifestPath -Raw | ConvertFrom-Json
}
catch {
    throw "manifest.json is not valid JSON: $($_.Exception.Message)"
}

if ($manifest.manifest_version -ne 3) {
    throw "Expected a Manifest V3 extension; found manifest version '$($manifest.manifest_version)'."
}

$packageFiles = @(
    'manifest.json',
    'background.js',
    'popup.html',
    'popup.js',
    'style.css',
    'timeStamps.html',
    'timeStamps.css',
    'INSTALL.txt'
)

foreach ($file in $packageFiles) {
    $sourcePath = Join-Path $repositoryRoot $file
    if (-not (Test-Path -LiteralPath $sourcePath -PathType Leaf)) {
        throw "Required extension file is missing: $sourcePath"
    }
}

$resourcesPath = Join-Path $repositoryRoot 'resources'
if (-not (Test-Path -LiteralPath $resourcesPath -PathType Container)) {
    throw "Required extension resources folder is missing: $resourcesPath"
}

$outputDirectory = Split-Path -Parent $OutputPath
if (-not [string]::IsNullOrWhiteSpace($outputDirectory) -and
    -not (Test-Path -LiteralPath $outputDirectory -PathType Container)) {
    New-Item -ItemType Directory -Path $outputDirectory -Force | Out-Null
}

$stagingDirectory = Join-Path ([System.IO.Path]::GetTempPath()) (
    'PokeTimer-package-' + [guid]::NewGuid().ToString('N')
)

try {
    New-Item -ItemType Directory -Path $stagingDirectory | Out-Null

    foreach ($file in $packageFiles) {
        Copy-Item -LiteralPath (Join-Path $repositoryRoot $file) -Destination $stagingDirectory
    }

    Copy-Item -LiteralPath $resourcesPath -Destination $stagingDirectory -Recurse
    Compress-Archive -Path (Join-Path $stagingDirectory '*') -DestinationPath $OutputPath -Force
}
finally {
    if (Test-Path -LiteralPath $stagingDirectory -PathType Container) {
        Remove-Item -LiteralPath $stagingDirectory -Recurse -Force
    }
}

Write-Output "Created extension package: $OutputPath"
Write-Output 'Extract the ZIP, then follow INSTALL.txt to load it in Chrome or Edge.'
