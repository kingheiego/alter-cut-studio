@echo off
chcp 65001 >nul
cd /d "%~dp0"
node "%~dp0start.mjs"
if errorlevel 1 (
  echo.
  echo [Alter Cut] Startup failed. Please make sure Node.js 22.19+ and FFmpeg are installed.
  pause
)
