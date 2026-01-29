#!/bin/bash

# o!helper - Bot Setup Script
# This script automates initial bot configuration

set -e

echo "╔═══════════════════════════════════════════╗"
echo "║       o!helper Bot Setup Script            ║"
echo "║    Discord osu! Tracking Bot Setup        ║"
echo "╚═══════════════════════════════════════════╝"
echo ""

# Check prerequisites
echo "📋 Checking prerequisites..."

if ! command -v bun &> /dev/null; then
    echo "❌ Bun is not installed. Please install Bun first:"
    echo "   https://bun.sh"
    exit 1
fi

if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js 18+:"
    echo "   https://nodejs.org/"
    exit 1
fi

echo "✅ Prerequisites met"
echo ""

# Create .env file if it doesn't exist
if [ ! -f ".env" ]; then
    echo "📝 Creating .env file..."
    cat > .env << 'EOF'
# Discord Bot Configuration
DISCORD_TOKEN=your_bot_token_here

# Database Configuration
DATABASE_URL=postgresql://user:password@localhost:5432/ohelper

# osu! API Configuration
OSU_CLIENT_ID=your_client_id_here
OSU_CLIENT_SECRET=your_client_secret_here

# API Server Configuration
API_PORT=8000
API_HOST=localhost

# Environment
NODE_ENV=development
EOF
    
    echo "⚠️  .env file created with placeholder values"
    echo "   Please update it with your actual credentials:"
    echo "   - DISCORD_TOKEN: Get from Discord Developer Portal"
    echo "   - OSU_CLIENT_ID and SECRET: Get from osu! settings"
    echo "   - DATABASE_URL: Your PostgreSQL connection string"
    echo ""
    read -p "Press Enter once you've updated .env file..."
else
    echo "✅ .env file already exists"
fi

echo ""
echo "📦 Installing dependencies..."
bun install

echo ""
echo "🗄️  Setting up database..."
bun run prisma:generate
bun run prisma:migrate

echo ""
echo "✅ Setup complete!"
echo ""
echo "🚀 To start the bot, run:"
echo "   bun run dev       (development with auto-reload)"
echo "   bun run start     (production)"
echo ""
echo "📚 Documentation:"
echo "   - Setup Guide: SETUP_GUIDE.md"
echo "   - API Docs: API_DOCUMENTATION.md"
echo "   - Command List: See /help in Discord"
echo ""
