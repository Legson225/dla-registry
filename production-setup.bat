@echo off
REM DJOLOGBAHA Registry - PRODUCTION Setup
REM Version 2.2.9 - Real-time, No Simulation

echo ========================================
echo DJOLOGBAHA Registry - PRODUCTION SETUP
echo Version 2.2.9
echo ========================================
echo.
echo This will initialize a PRODUCTION database
echo NO demo data, NO simulation
echo.
echo Press Ctrl+C to cancel, or
pause

REM Check directory
if not exist "backend" (
    echo ERROR: Run from dla-registry-v2.2.9 folder
    pause
    exit /b 1
)

REM Step 1: Remove problematic package.json
echo.
echo [1/4] Removing problematic package.json...
if exist "package.json" del package.json
echo       Done.

REM Step 2: Create data directory
echo.
echo [2/4] Creating data directory...
if not exist "data" mkdir data
echo       Done.

REM Step 3: Check better-sqlite3
echo.
echo [3/4] Checking dependencies...
cd backend
call npm list better-sqlite3 >nul 2>&1
if errorlevel 1 (
    echo       Installing better-sqlite3...
    call npm install better-sqlite3 --legacy-peer-deps
)
echo       Done.

REM Step 4: Initialize PRODUCTION database
echo.
echo [4/4] Initializing PRODUCTION database...
echo.

REM Create production init script
(
echo const Database = require('better-sqlite3'^);
echo const fs = require('fs'^);
echo const path = require('path'^);
echo const crypto = require('crypto'^);
echo.
echo const DB_PATH = path.join(__dirname, '..', 'data', 'djologbaha-registry.db'^);
echo const SCHEMA_FILE = path.join(__dirname, '..', 'database', 'schema.sql'^);
echo.
echo console.log('Initializing PRODUCTION database...'^);
echo console.log(''^);
echo.
echo // Remove old database if exists
echo if (fs.existsSync(DB_PATH^)^) {
echo   console.log('WARNING: Existing database will be replaced!'^);
echo   console.log('Press Ctrl+C within 3 seconds to cancel...'^);
echo   const start = Date.now(^);
echo   while (Date.now(^) - start ^< 3000^) {}
echo   fs.unlinkSync(DB_PATH^);
echo   console.log('Old database removed.'^);
echo }
echo.
echo // Create database
echo const db = new Database(DB_PATH^);
echo db.pragma('journal_mode = WAL'^);
echo db.pragma('foreign_keys = ON'^);
echo db.pragma('synchronous = NORMAL'^);
echo.
echo // Load and execute schema
echo if (^!fs.existsSync(SCHEMA_FILE^)^) {
echo   console.error('ERROR: Schema file not found at:', SCHEMA_FILE^);
echo   process.exit(1^);
echo }
echo.
echo const schema = fs.readFileSync(SCHEMA_FILE, 'utf8'^);
echo db.exec(schema^);
echo.
echo console.log('✓ Database created'^);
echo console.log('✓ Schema applied'^);
echo console.log('✓ WAL mode enabled'^);
echo console.log(''^);
echo.
echo // Generate ADMIN API key (for system management ONLY^)
echo const adminKey = 'DJOLO_API_ADMIN_' + crypto.randomBytes(12^).toString('hex'^).toUpperCase(^);
echo const adminSecret = crypto.randomBytes(32^).toString('hex'^);
echo const hashedSecret = crypto.createHash('sha256'^).update(adminSecret^).digest('hex'^);
echo.
echo db.prepare(`
echo   INSERT INTO api_keys (
echo     api_key, api_secret, owner_type, owner_name,
echo     permissions, rate_limit, status, created_at, total_requests
echo   ^) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?^)
echo `^).run(
echo   adminKey,
echo   hashedSecret,
echo   'ADMIN',
echo   'System Administrator',
echo   JSON.stringify(['*']^),
echo   10000,
echo   'ACTIVE',
echo   new Date(^).toISOString(^),
echo   0
echo ^);
echo.
echo db.close(^);
echo.
echo console.log('========================================'^);
echo console.log('PRODUCTION DATABASE INITIALIZED'^);
echo console.log('========================================'^);
echo console.log(''^);
echo console.log('Database Location:'^);
echo console.log('  ' + DB_PATH^);
echo console.log(''^);
echo console.log('ADMIN API KEY (for system management^):'^);
echo console.log('  Key:    ' + adminKey^);
echo console.log('  Secret: ' + adminSecret^);
echo console.log(''^);
echo console.log('⚠️  IMPORTANT:'^);
echo console.log('  - Save these credentials securely!'^);
echo console.log('  - Use this key ONLY for admin operations'^);
echo console.log('  - Create customer API keys via API or admin panel'^);
echo console.log(''^);
echo console.log('NEXT STEPS:'^);
echo console.log('  1. Configure .env files (backend and frontend^)'^);
echo console.log('  2. Set up payment gateway (Stripe/PayPal^)'^);
echo console.log('  3. Configure LEVEE fund (8%% collection^)'^);
echo console.log('  4. Start servers: start-simple.bat'^);
echo console.log('  5. Create real licenses via admin panel'^);
echo console.log(''^);
echo console.log('DATABASE IS READY FOR PRODUCTION USE'^);
echo console.log('No demo data, no simulation, ready for real operations.'^);
echo console.log(''^);
) > production-init.js

REM Run production init
node production-init.js
set INIT_RESULT=%errorlevel%

REM Cleanup
del production-init.js
cd ..

if %INIT_RESULT% neq 0 (
    echo.
    echo [ERROR] Initialization failed!
    pause
    exit /b 1
)

echo ========================================
echo PRODUCTION SETUP COMPLETE
echo ========================================
echo.
echo Your database is ready for REAL operations:
echo   - Real license sales (FREE, PREMIUM, ENTERPRISE, LIFETIME^)
echo   - Real agent registration
echo   - Real mining operations
echo   - Real-time monitoring
echo   - Real payment processing
echo.
echo Next: Configure production settings
echo   1. Edit backend/.env (API keys, payment, etc.^)
echo   2. Edit frontend/.env.local (API URL, etc.^)
echo   3. Start: start-simple.bat
echo.
pause