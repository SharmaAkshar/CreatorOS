@echo off
setlocal EnableExtensions
cd /d "%~dp0"
title CreatorOS - Local Setup

where node >nul 2>&1 || goto missing
where npm >nul 2>&1 || goto missing
where git >nul 2>&1 || goto missing

echo CreatorOS Setup (v0.1.0-alpha)
echo Installs local npm dependencies and missing external skill files after your confirmation.
echo Optional Python packages, FFmpeg, API keys, and paid provider accounts are configured only when needed.
echo See DEPENDENCIES.md for details.
echo.

choice /C YN /M "Install missing npm dependencies and local skill files"
if errorlevel 2 goto cancelled

echo [1/4] Checking and installing npm packages...
call npm install
if errorlevel 1 goto failed

echo [2/4] Running Step 0 environment preparation (installing missing skills)...
call npm run step0 -- --install-missing --yes
if errorlevel 1 goto failed

echo [3/4] Verifying style guides and pipeline state...
call npm run styles:check
if errorlevel 1 goto failed

echo [4/4] Running environment doctor...
call npm run doctor
if errorlevel 1 goto failed

echo.
echo Setup checks passed! Open this folder in your AI agent and paste:
echo   Read AGENTS.md and PIPELINE_STATE.json. Initialise CreatorOS, check my environment, install missing dependencies after obtaining my approval, and start or resume the production pipeline.
pause
exit /b 0

:missing
echo [ERROR] Node.js, npm, and Git are required on PATH. Install them and retry. See DEPENDENCIES.md.
goto failed

:cancelled
echo Setup cancelled by user.
pause
exit /b 0

:failed
echo.
echo [ERROR] Setup did not finish or mandatory prerequisites are missing.
echo Review the messages above and check DEPENDENCIES.md for recovery steps.
pause
exit /b 1
