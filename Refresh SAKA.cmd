@echo off
cd /d "%~dp0"
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0refresh.ps1"
if errorlevel 1 (
 echo Refresh failed. The existing dataset is still available.
) else (
 echo Refresh complete. Reload the SAKA page to see the latest figures.
)
pause
