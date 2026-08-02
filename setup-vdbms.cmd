@echo off
setlocal
cd /d "%~dp0"

py -3 -m venv .venv
if errorlevel 1 (
  echo Could not create a virtual environment with py -3.
  echo Install Python 3, then run this file again.
  pause
  exit /b 1
)

".venv\Scripts\python.exe" -m pip install --upgrade pip
".venv\Scripts\python.exe" -m pip install -r requirements.txt

echo.
echo Setup complete. Run start-vdbms.cmd to launch VDBMS Studio.
pause
