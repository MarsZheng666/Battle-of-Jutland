@echo off
setlocal
cd /d "%~dp0"
where.exe node >nul 2>&1
if errorlevel 1 (
  echo Please install Node.js 22 or newer from https://nodejs.org/ and try again.
  pause
  exit /b 1
)
if not exist "dist\index.html" (
  echo No built website. In the source tree run npm ci and npm run build first.
  pause
  exit /b 1
)
echo Jutland - Keep this window open while viewing. Press Ctrl+C to stop.
node tools\serve.mjs dist 0 --open
if errorlevel 1 pause
