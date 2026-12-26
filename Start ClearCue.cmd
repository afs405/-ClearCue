@echo off
setlocal
cd /d "%~dp0"
set "PY=python"
for /f "delims=" %%P in ('where pdfinfo.exe 2^>nul') do if exist "%%~dpP..\..\..\..\python\python.exe" set "PY=%%~dpP..\..\..\..\python\python.exe"
"%PY%" -B -c "import sys;assert sys.version_info >= (3,10)" 2>nul
if errorlevel 1 (
 echo Install Python 3.10 or newer with PATH enabled, then try again.
 pause
 exit /b 1
)
"%PY%" -B -c "import pypdf" 2>nul
if errorlevel 1 echo For PDF support run python -m pip install -r requirements.txt
"%PY%" -B launch.py
if errorlevel 1 pause
