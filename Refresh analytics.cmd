@echo off
cd /d "%~dp0"
node report.cjs
if errorlevel 1 (
  echo Check your cf login and internet connection, then try again.
  pause
  exit /b 1
)
start "" "dist\analytics.html"
