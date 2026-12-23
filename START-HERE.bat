@echo off
setlocal
cd /d "%~dp0"
node -e "process.exit(Number(process.versions.node.split('.')[0]) >= 22 ? 0 : 1)" 2>nul
if errorlevel 1 (
  echo Install Node.js 24 LTS from https://nodejs.org/ and then run this file again.
  pause
  exit /b 1
)
echo Keep this window open while using the catalogue studio.
echo Download your ZIP before closing this window.
node --env-file-if-exists=.env launch.mjs
if errorlevel 1 pause
