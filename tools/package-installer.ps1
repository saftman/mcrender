[CmdletBinding()]
param(
    [string] $Compiler = $env:REALTM_ISCC,
    [string] $PortableZip
)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$version = (Get-Content -Raw -LiteralPath (Join-Path $root 'package.json') | ConvertFrom-Json).version
if ($version -notmatch '^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$') {
    throw 'Die Version aus package.json ist ungültig.'
}
$release = Join-Path $root 'release'
if (-not $PortableZip) {
    $PortableZip = Join-Path $release "RealTM-Render-Studio-$version-Windows-x64.zip"
}
if (-not $Compiler) {
    $command = Get-Command ISCC.exe -ErrorAction SilentlyContinue
    if ($command) { $Compiler = $command.Source }
}
if (-not $Compiler -or -not (Test-Path -LiteralPath $Compiler -PathType Leaf)) {
    throw 'ISCC.exe aus Inno Setup 7 fehlt. Pfad per -Compiler oder REALTM_ISCC angeben.'
}
$Compiler = (Resolve-Path -LiteralPath $Compiler).Path
$PortableZip = (Resolve-Path -LiteralPath $PortableZip).Path
$digest = (Get-Content -Raw -LiteralPath "$PortableZip.sha256").Trim().Split(' ')[0]
if ($digest -notmatch '^[0-9a-f]{64}$' -or
    $digest -ne (Get-FileHash -LiteralPath $PortableZip -Algorithm SHA256).Hash) {
    throw 'Die SHA-256-Prüfsumme der portablen ZIP-Datei stimmt nicht.'
}

$tempRoot = [IO.Path]::GetFullPath([IO.Path]::GetTempPath())
$stage = Join-Path $tempRoot ('realtm-installer-' + [Guid]::NewGuid().ToString('N'))
New-Item -Path $stage -ItemType Directory | Out-Null
try {
    Expand-Archive -LiteralPath $PortableZip -DestinationPath $stage
    $payload = Join-Path $stage 'RealTM-Render-Studio'
    foreach ($required in 'RealTM Render Studio.exe', 'runtime/node.exe', 'dist/index.html', 'server.mjs') {
        if (-not (Test-Path -LiteralPath (Join-Path $payload $required) -PathType Leaf)) {
            throw "Datei fehlt im portablen Paket: $required"
        }
    }
    & $Compiler "/O$release" "/DAppVersion=$version" "/DPayloadDir=$payload" (Join-Path $root 'installer/RealTM.iss')
    if ($LASTEXITCODE -ne 0) { throw "ISCC meldet Exit-Code $LASTEXITCODE." }
    $installer = Join-Path $release "RealTM-Render-Studio-$version-Windows-x64-Setup.exe"
    $checksum = (Get-FileHash -LiteralPath $installer -Algorithm SHA256).Hash.ToLowerInvariant()
    "$checksum  $([IO.Path]::GetFileName($installer))" | Set-Content -LiteralPath "$installer.sha256" -Encoding ascii
    Get-Item -LiteralPath $installer | Select-Object FullName, Length
}
finally {
    if ([IO.Path]::GetDirectoryName([IO.Path]::GetFullPath($stage)).TrimEnd('\') -eq $tempRoot.TrimEnd('\') -and
        [IO.Path]::GetFileName($stage) -match '^realtm-installer-[0-9a-f]{32}$') {
        Remove-Item -LiteralPath $stage -Recurse -Force
    }
}
