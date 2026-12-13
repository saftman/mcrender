[CmdletBinding()]
param([Parameter(Mandatory)][string] $Installer)

$ErrorActionPreference = 'Stop'
$Installer = (Resolve-Path -LiteralPath $Installer).Path
$uninstallKey = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\{1D402912-F8B7-4ABB-BC9D-77B90934D58C}_is1'
$programs = [System.Environment]::GetFolderPath('Programs')
$group = Join-Path $programs 'RealTM Render Studio'
if ((Test-Path -LiteralPath $uninstallKey) -or (Test-Path -LiteralPath $group)) {
    throw 'Smoke test requires a clean user account. RealTM Render Studio is already registered.'
}

$originalPort = $env:REALTM_PORT
$shell = New-Object -ComObject WScript.Shell
foreach ($language in 'de', 'en') {
    $target = Join-Path ([IO.Path]::GetTempPath()) ('RealTM Installer Smoke ' + [Guid]::NewGuid().ToString('N'))
    try {
        $process = Start-Process -FilePath $Installer -ArgumentList @(
            '/VERYSILENT', '/SUPPRESSMSGBOXES', '/NORESTART', '/TASKS=desktopicon', "/LANG=$language", ('/DIR="' + $target + '"')
        ) -Wait -PassThru -WindowStyle Hidden
        if ($process.ExitCode -ne 0) { throw "Setup exited with code $($process.ExitCode)." }
        $registeredPath = (Get-ItemProperty -LiteralPath $uninstallKey).InstallLocation.TrimEnd('\')
        if ($registeredPath -ne $target) { throw 'Wrong registered installation directory.' }
        $languageMarker = Join-Path $target 'dist/setup-language.txt'
        if ((Get-Content -Raw -LiteralPath $languageMarker).Trim() -cne $language) {
            throw 'The installed language marker is incorrect.'
        }
        $launcher = Join-Path $target 'RealTM Render Studio.exe'
        $linkPath = Join-Path $group 'RealTM Render Studio.lnk'
        $startLink = if (Test-Path -LiteralPath $linkPath -PathType Leaf) { $shell.CreateShortcut($linkPath) }
        if (-not $startLink -or $startLink.TargetPath -ne $launcher -or
            $startLink.IconLocation -notlike '*realtm.ico*') {
            throw 'The per-user Start menu link is incorrect.'
        }
        $desktopLink = Join-Path ([System.Environment]::GetFolderPath('Desktop')) 'RealTM Render Studio.lnk'
        $desktopShortcut = if (Test-Path -LiteralPath $desktopLink -PathType Leaf) { $shell.CreateShortcut($desktopLink) }
        if (-not $desktopShortcut -or $desktopShortcut.TargetPath -ne $launcher -or
            $desktopShortcut.IconLocation -notlike '*realtm.ico*') {
            throw 'The optional desktop link is missing or incorrect.'
        }
        $installedIcon = Join-Path $target 'realtm.ico'
        if (-not (Test-Path -LiteralPath $installedIcon -PathType Leaf)) {
            throw 'The installed application icon is missing.'
        }
        $listener = [Net.Sockets.TcpListener]::new([Net.IPAddress]::Loopback, 0)
        $listener.Start()
        try { $env:REALTM_PORT = $listener.LocalEndpoint.Port }
        finally { $listener.Stop() }
        $app = Start-Process -FilePath $launcher -ArgumentList '--check' -Wait -PassThru -WindowStyle Hidden
        if ($app.ExitCode -ne 0) { throw "Installed launcher exited with code $($app.ExitCode)." }
    }
    finally {
        $env:REALTM_PORT = $originalPort
        $uninstaller = Join-Path $target 'unins000.exe'
        if (Test-Path -LiteralPath $uninstaller -PathType Leaf) {
            $process = Start-Process -FilePath $uninstaller -ArgumentList '/VERYSILENT', '/SUPPRESSMSGBOXES', '/NORESTART' -Wait -PassThru -WindowStyle Hidden
            if ($process.ExitCode -ne 0) { throw "Uninstall exited with code $($process.ExitCode)." }
        }
    }
    if ((Test-Path -LiteralPath $target) -or (Test-Path -LiteralPath $uninstallKey) -or (Test-Path -LiteralPath $group) -or (Test-Path -LiteralPath $desktopLink)) {
        throw 'The installer did not remove the test copy completely.'
    }
    Write-Output "OK $language - installation, language marker, shortcut, launcher and uninstallation"
}
