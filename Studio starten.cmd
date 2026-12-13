@echo off
setlocal
if exist "%~dp0RealTM Render Studio.exe" (
  start "" "%~dp0RealTM Render Studio.exe"
  exit /b 0
)
cd /d "%~dp0"
set "STUDIO_NODE=node.exe"
if exist "runtime\node.exe" (
  set "STUDIO_NODE=%CD%\runtime\node.exe"
) else (
  where node >nul 2>nul
  if errorlevel 1 (
    echo Node.js ist fuer den lokalen Start erforderlich.
    pause
    exit /b 1
  )
)
if not exist "dist\index.html" (
  echo Build fehlt. Fuehre npm ci und npm run build aus.
  pause
  exit /b 1
)
if not defined REALTM_PORT set "REALTM_PORT=47831"
powershell -NoProfile -Command "$url='http://127.0.0.1:' + $env:REALTM_PORT + '/'; $check={try{(Invoke-WebRequest -UseBasicParsing -Uri $url -TimeoutSec 1).Content -match 'RealTM Render Studio'}catch{$false}}; if(-not (& $check)){Start-Process -FilePath $env:STUDIO_NODE -ArgumentList 'server.mjs' -WorkingDirectory (Get-Location).Path -WindowStyle Hidden; for($i=0;$i -lt 12 -and -not (& $check);$i++){Start-Sleep -Milliseconds 250}}; if(& $check){Start-Process $url}else{exit 1}"
if errorlevel 1 (
  echo Das Studio konnte auf Port %REALTM_PORT% nicht gestartet werden.
  pause
  exit /b 1
)
