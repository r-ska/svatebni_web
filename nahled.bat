@echo off
chcp 65001 >nul
cd /d "%~dp0"
set PYTHONIOENCODING=utf-8
title Svatebni stranka
py -3 -c "import sys" >nul 2>&1
if not errorlevel 1 (
  py -3 nahled.py
  if errorlevel 1 pause
  goto :eof
)
python -c "import sys" >nul 2>&1
if not errorlevel 1 (
  python nahled.py
  if errorlevel 1 pause
  goto :eof
)
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0nahled.ps1"
if errorlevel 1 pause
