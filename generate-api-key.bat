@echo off
REM Generate API Key - Quick Script
REM DJOLOGBAHA Registry v2.2.9

echo ========================================
echo DJOLOGBAHA - API Key Generator
echo ========================================
echo.

REM Check if we're in the right directory
if not exist "scripts\generate-api-key.js" (
    echo ERROR: generate-api-key.js not found!
    echo Please run this from the dla-registry-v2.2.9 folder
    echo.
    pause
    exit /b 1
)

REM Check if database exists
if not exist "data\djologbaha-registry.db" (
    echo WARNING: Database not found!
    echo.
    echo Initializing database first...
    powershell -ExecutionPolicy Bypass -File init-db.ps1
    echo.
)

REM Generate API key
node scripts\generate-api-key.js %*

echo.
pause