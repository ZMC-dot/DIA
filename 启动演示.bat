@echo off
cd /d "%~dp0"
if exist "dist\CMIES-Diagnosis-demo.html" (
  start "" "dist\CMIES-Diagnosis-demo.html"
) else (
  start "" "index.html"
)

