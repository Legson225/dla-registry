@echo off
set DB_HOST=localhost
set DB_PORT=5432
set DB_NAME=dla_registry
set DB_USER=postgres
set DB_PASSWORD=DlaPass2024
set REDIS_HOST=localhost
set REDIS_PORT=6379
set REDIS_PASSWORD=
set JWT_SECRET=DlaRegistrySecretKey2024SuperSecure32
set NODE_ENV=development
set PORT=3000
set CRON_ENABLED=true
set FEATURE_CHAT=true
set FEATURE_AI_AGENTS=true
set FEATURE_ANALYTICS=true
set WS_PORT=3001
set WS_PATH=/ws
npm run dev
pause