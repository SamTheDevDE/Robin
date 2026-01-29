@echo off
REM o!helper - Bot Setup Script for Windows
REM This script automates initial bot configuration

echo.
echo ╔═══════════════════════════════════════════╗
echo ║       o!helper Bot Setup Script            ║
echo ║    Discord osu! Tracking Bot Setup        ║
echo ╚═══════════════════════════════════════════╝
echo.

REM Check prerequisites
echo 📋 Checking prerequisites...

where bun >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo ❌ Bun is not installed. Please install Bun first:
    echo    https://bun.sh
    exit /b 1
)

where node >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo ❌ Node.js is not installed. Please install Node.js 18+:
    echo    https://nodejs.org/
    exit /b 1
)

echo ✅ Prerequisites met
echo.

REM Create .env file if it doesn't exist
if not exist ".env" (
    echo 📝 Creating .env file...
    (
        echo # Discord Bot Configuration
        echo DISCORD_TOKEN=your_bot_token_here
        echo.
        echo # Database Configuration
        echo DATABASE_URL=postgresql://user:password@localhost:5432/ohelper
        echo.
        echo # osu! API Configuration
        echo OSU_CLIENT_ID=your_client_id_here
        echo OSU_CLIENT_SECRET=your_client_secret_here
        echo.
        echo # API Server Configuration
        echo API_PORT=8000
        echo API_HOST=localhost
        echo.
        echo # Environment
        echo NODE_ENV=development
    ) > .env
    
    echo ⚠️  .env file created with placeholder values
    echo    Please update it with your actual credentials:
    echo    - DISCORD_TOKEN: Get from Discord Developer Portal
    echo    - OSU_CLIENT_ID and SECRET: Get from osu! settings
    echo    - DATABASE_URL: Your PostgreSQL connection string
    echo.
    pause
) else (
    echo ✅ .env file already exists
)

echo.
echo 📦 Installing dependencies...
call bun install

echo.
echo 🗄️  Setting up database...
call bun run prisma:generate
call bun run prisma:migrate

echo.
echo ✅ Setup complete!
echo.
echo 🚀 To start the bot, run:
echo    bun run dev       (development with auto-reload^)
echo    bun run start     (production^)
echo.
echo 📚 Documentation:
echo    - Setup Guide: SETUP_GUIDE.md
echo    - API Docs: API_DOCUMENTATION.md
echo    - Command List: See /help in Discord
echo.
pause
