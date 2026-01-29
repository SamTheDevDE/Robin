# o!helper - Configuration Examples

## Environment Variables (.env)

### Minimal Configuration
```env
DISCORD_TOKEN=MzU0MDk1OTI5NDYwNDc5NzQ0.DLsCWw.example_token_here
DATABASE_URL=postgresql://user:password@localhost:5432/ohelper
OSU_CLIENT_ID=12345
OSU_CLIENT_SECRET=your_secret_here
```

### Full Configuration
```env
# Discord Bot
DISCORD_TOKEN=your_bot_token_here
DISCORD_GUILD_ID=optional_guild_id_for_testing

# Database
DATABASE_URL=postgresql://ohelper:password@localhost:5432/ohelper
DATABASE_LOGGING=false

# osu! API
OSU_CLIENT_ID=your_osu_client_id
OSU_CLIENT_SECRET=your_osu_client_secret

# API Server
API_PORT=8000
API_HOST=0.0.0.0
API_CORS=*

# Environment
NODE_ENV=development
DEBUG=true
```

## Database Configuration

### PostgreSQL Connection String Format
```
postgresql://username:password@host:port/database
```

Examples:
```
# Local development
postgresql://postgres:password@localhost:5432/ohelper

# Docker
postgresql://ohelper:password@postgres:5432/ohelper

# Heroku
postgresql://user:password@ec2-XXX-XXX-XXX-XXX.compute-1.amazonaws.com:5432/d123456
```

## Guild Settings Defaults

When a bot joins a new guild, these default settings are created:

```json
{
  "guildId": "guild_id",
  "prefix": "!",
  "embedColor": "#4052D9",
  "notificationChannelId": null,
  "enableNotifications": true,
  "enableTracking": true,
  "trackingInterval": 10,
  "defaultMentionRole": null
}
```

## Notification Template Examples

### FC (Full Combo) Notification
```json
{
  "eventType": "FC",
  "messageTemplate": {
    "content": "🎉 {player} just got a Full Combo on {map}! {accuracy}% | {pp}pp"
  },
  "enabled": true,
  "channelId": "your_channel_id"
}
```

### SS (Super Saiyan) Notification
```json
{
  "eventType": "SS",
  "messageTemplate": {
    "content": "⭐ {player} just got an SS on {map}! Perfect play! {pp}pp"
  },
  "enabled": true,
  "channelId": "your_channel_id",
  "mentionRoleId": "your_role_id"
}
```

### Rank Up Notification
```json
{
  "eventType": "RANK_UP",
  "messageTemplate": {
    "content": "📈 {player} ranked up! #{previousRank} → #{currentRank}"
  },
  "enabled": true,
  "channelId": "your_channel_id"
}
```

### New Score Notification
```json
{
  "eventType": "NEW_SCORE",
  "messageTemplate": {
    "content": "{player} just set a new score on {map}!\nScore: {score} | Accuracy: {accuracy}% | {pp}pp"
  },
  "enabled": true,
  "channelId": "your_channel_id"
}
```

## Prisma Configuration

### Database Connection Pool (prisma/schema.prisma)
```prisma
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

// Connection pooling settings (for production)
// Add to .env:
// DATABASE_URL="postgresql://...?schema=public&connection_limit=5"
```

## API Configuration

### CORS Settings
```env
# Allow all origins (development)
API_CORS=*

# Specific origins only
API_CORS=https://example.com,https://app.example.com

# No CORS (same-origin only)
API_CORS=false
```

### Rate Limiting
```env
# Requests per minute
API_RATE_LIMIT=100

# Rate limit window (milliseconds)
API_RATE_LIMIT_WINDOW=60000
```

## Notification Channel Configuration

### Using Text Channels
```
1. Create text channel: #bot-notifications
2. Copy channel ID (right-click → Copy ID)
3. Set in bot: /settings notifications channel #bot-notifications
```

### Using Threads
```
1. Right-click on channel → Create Post
2. Copy thread ID
3. Set as notification channel (requires special handling)
```

## Role and User Mentions

### Configure Mentions by Event Type
```bash
# Mention role for FC events
/notifications role-mention fc @high-scores

# Mention user for SS events
/notifications user-mention ss @player-name

# Multiple mentions
/notifications mentions "fc=role1,role2 ss=user1"
```

## Tracking Configuration

### Set Performance Thresholds
```bash
# Only notify for 200+ pp plays
/tracking add username minpp=200

# Only notify for 95%+ accuracy
/tracking add username minaccuracy=95

# Both filters
/tracking add username minpp=150 minaccuracy=90
```

### Adjust Tracking Intervals
```bash
# Check every 5 minutes (frequent, higher API usage)
/settings tracking-interval 5

# Check every 30 minutes (moderate)
/settings tracking-interval 30

# Check every 60 minutes (minimal API usage)
/settings tracking-interval 60
```

## Docker Environment Variables

### docker-compose.yml
```yaml
environment:
  DISCORD_TOKEN: ${DISCORD_TOKEN}
  DATABASE_URL: postgresql://ohelper:${DB_PASSWORD}@postgres:5432/ohelper
  OSU_CLIENT_ID: ${OSU_CLIENT_ID}
  OSU_CLIENT_SECRET: ${OSU_CLIENT_SECRET}
  NODE_ENV: production
  API_PORT: 8000
```

### .env.docker
```env
DISCORD_TOKEN=your_token
DB_PASSWORD=secure_password
OSU_CLIENT_ID=your_id
OSU_CLIENT_SECRET=your_secret
```

## Logging Configuration

### Console Output Levels
```env
# Debug: Verbose logging
LOG_LEVEL=debug

# Info: General information
LOG_LEVEL=info

# Warn: Warnings only
LOG_LEVEL=warn

# Error: Errors only
LOG_LEVEL=error
```

### Log Files
```env
# Enable file logging
LOG_FILE=true
LOG_DIR=./logs

# Log rotation
LOG_MAX_SIZE=10m
LOG_MAX_FILES=7
```

## Development Configuration

### .env.development
```env
NODE_ENV=development
DEBUG=true
DISCORD_GUILD_ID=your_test_guild_id
API_PORT=8000
DATABASE_LOGGING=true
```

### .env.production
```env
NODE_ENV=production
DEBUG=false
API_PORT=3000
DATABASE_LOGGING=false
```

## Advanced: Custom Embed Colors

### Preset Colors
```
Default (Blurple): #4052D9
Discord Dark: #2C2F33
Success: #00FF00
Error: #FF0000
Warning: #FFA500
Info: #0099FF
```

### Set Server Color
```bash
/settings color #FF5733
```

## Advanced: Custom Command Prefix

### Change Prefix
```bash
/settings prefix ?
```

### Multi-character Prefix
```bash
/settings prefix o!
```

## Performance Tuning

### Database Optimization
```sql
-- Create indexes for frequent queries
CREATE INDEX idx_tracked_players_guild ON tracked_players(guild_id);
CREATE INDEX idx_tracked_players_last_checked ON tracked_players(last_checked);
CREATE INDEX idx_notifications_guild ON notification_templates(guild_id);
```

### API Optimization
```env
# Enable response caching
API_CACHE=true
API_CACHE_TTL=300

# Connection pooling
DATABASE_POOL_SIZE=10
```

## Backup and Recovery

### Database Backup
```bash
# PostgreSQL backup
pg_dump -U ohelper ohelper > backup.sql

# Restore from backup
psql -U ohelper ohelper < backup.sql
```

### Docker Volume Backup
```bash
docker run --rm -v ohelper_postgres_data:/data -v $(pwd):/backup \
  alpine tar czf /backup/postgres_backup.tar.gz /data
```

---

For more information, see [SETUP_GUIDE.md](SETUP_GUIDE.md) or [API_DOCUMENTATION.md](API_DOCUMENTATION.md)
