@echo off
REM DJOLOGBAHA Registry - Complete Setup
REM Version 2.2.9

echo ========================================
echo DJOLOGBAHA Registry - Complete Setup
echo Version 2.2.9
echo ========================================
echo.

REM Check directory
if not exist "backend" (
    echo ERROR: Please run from dla-registry-v2.2.9 folder
    pause
    exit /b 1
)

REM Step 1: Fix package.json
echo Step 1: Fixing package.json...
if exist "package-root.json" (
    copy package.json package.json.backup >nul 2>&1
    copy package-root.json package.json >nul
    echo   [OK] package.json fixed
) else (
    echo Creating minimal package.json...
    echo {"name":"djologbaha-registry","version":"2.2.9","private":true} > package.json
    echo   [OK] package.json created
)
echo.

REM Step 2: Create data directory
echo Step 2: Creating data directory...
if not exist "data" mkdir data
echo   [OK] Data directory ready
echo.

REM Step 3: Check better-sqlite3
echo Step 3: Checking dependencies...
cd backend
call npm list better-sqlite3 >nul 2>&1
if errorlevel 1 (
    echo   [WARNING] better-sqlite3 not found
    echo   Installing better-sqlite3...
    call npm install better-sqlite3 --legacy-peer-deps
)
cd ..
echo   [OK] Dependencies OK
echo.

REM Step 4: Initialize database
echo Step 4: Initializing database...
node init-db.js
if errorlevel 1 (
    echo.
    echo [ERROR] Database initialization failed!
    echo.
    pause
    exit /b 1
)

echo.
echo ========================================
echo Setup Complete!
echo ========================================
echo.
echo You can now start the application:
echo   quick-start.bat
echo.
echo Or manually:
echo   Terminal 1: cd backend  ^&^& npm start
echo   Terminal 2: cd frontend ^&^& npm start
echo.
pause