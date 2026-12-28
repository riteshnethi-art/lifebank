@echo off
setlocal
cd /d "%~dp0"

if not exist "node_modules" (
  echo Installing dependencies, this may take a few minutes...
  call npm install
)

powershell -NoProfile -Command "if (Test-NetConnection -ComputerName 127.0.0.1 -Port 5433 -InformationLevel Quiet -WarningAction SilentlyContinue) { exit 0 } else { exit 1 }"
if errorlevel 1 (
  echo Starting the local database...
  start "LifeBank Database" cmd /k "node scripts\dev-db.mjs"
  timeout /t 8 /nobreak >nul
) else (
  echo Local database is already running.
)

echo Starting LifeBank...
start "LifeBank App" cmd /k "npm run dev"
timeout /t 6 /nobreak >nul
start "" http://localhost:3000

echo.
echo LifeBank is starting at http://localhost:3000
echo Keep the two terminal windows open while you use the app.
echo Close them to stop the app and database.
timeout /t 5 >nul
