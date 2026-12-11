@echo off
title ARKANA - Shattered Realms
cd /d "%~dp0"
echo Installing game requirements (first run only)...
call npm install
if errorlevel 1 (
  echo.
  echo INSTALL FAILED. Check your internet connection and Node.js installation.
  pause
  exit /b 1
)
echo.
echo Starting ARKANA...
call npm run dev
pause
