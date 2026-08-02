@echo off
setlocal
cd /d "%~dp0"

if exist ".venv\Scripts\python.exe" (
  ".venv\Scripts\python.exe" -c "import flask" >nul 2>nul
  if errorlevel 1 (
    echo Flask dependencies are missing. Run setup-vdbms.cmd first.
    pause
    exit /b 1
  )
  ".venv\Scripts\python.exe" dev_server.py
  goto :eof
)

py -3 dev_server.py
if %ERRORLEVEL% EQU 0 goto :eof

python dev_server.py
