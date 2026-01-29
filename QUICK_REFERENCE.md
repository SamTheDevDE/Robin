# o!helper - Quick Reference

## Command Cheat Sheet

### 👤 Profile Commands
```
/profile [username]           View osu! profile
/recent [username] [limit]    View recent plays (max 10)
/top [username] [limit]       View top plays (max 10)
```

### 🗺️ Beatmap Commands
```
/beatmap [beatmap-id]         Show beatmap details
/bmsearch [query]             Search for beatmaps
```

### 🔄 Comparison
```
/compare [beatmap-id] [players]    Compare scores on beatmap
```

### 🔗 Linking
```
/link [osu-username]          Link Discord to osu!
/unlink                       Remove account link
```

### ⚙️ Admin Commands
```
/settings prefix [prefix]     Change command prefix
/settings color [hex-code]    Set embed color
/settings view                View current settings

/notifications channel [#ch]  Set notification channel
/notifications toggle [bool]  Enable/disable notifications

/tracking add [user] [@ping]  Add player to track
/tracking remove [user]       Stop tracking player
/tracking list                View tracked players
```

---

## API Endpoints Cheat Sheet

### Health & Status
```
GET /health                   Check API status
```

### User Profiles
```
GET /api/profile/:userId              Get user profile
GET /api/profile/compare?u1=&u2=      Compare users
```

### Plays
```
GET /api/plays/recent?userId=&limit=        Get recent plays
GET /api/plays/top?userId=&limit=           Get top plays
```

### Beatmaps
```
GET /api/beatmap/:beatmapId            Get beatmap info
GET /api/beatmap/search?query=&limit=  Search beatmaps
```

### Scores
```
POST /api/scores/compare?beatmapId=&userIds=    Compare scores
GET /api/scores/:userId/:beatmapId              Get user score
```

### Account Linking
```
POST /api/link                         Link account
POST /api/link/unlink                  Unlink account
GET /api/link/:discordId               Get linked account
```

### Notifications
```
GET /api/notifications?guildId=              Get templates
PUT /api/notifications/:eventType            Update template
POST /api/notifications/:eventType/test      Test notification
```

### Tracking
```
GET /api/tracking?guildId=             Get tracked players
POST /api/tracking                     Add tracked player
DELETE /api/tracking/:osuUserId        Remove tracked player
PUT /api/tracking/:osuUserId           Update tracking settings
```

### Settings
```
GET /api/settings?guildId=             Get guild settings
PUT /api/settings?guildId=             Update settings
```

---

## Environment Variables

### Required
```env
DISCORD_TOKEN=your_bot_token
DATABASE_URL=postgresql://user:pw@host/db
OSU_CLIENT_ID=your_id
OSU_CLIENT_SECRET=your_secret
```

### Optional
```env
API_PORT=8000
API_HOST=localhost
NODE_ENV=development
LOG_LEVEL=info
```

---

## File Locations

### Source Code
```
Commands:     src/commands/slash/ and src/commands/message/
API:          src/api/controllers/ and src/api/routes/
Services:     src/services/
Database:     prisma/schema.prisma
```

### Documentation
```
Setup:              SETUP_GUIDE.md
API Reference:      API_DOCUMENTATION.md
Configuration:      CONFIGURATION.md
Troubleshooting:    TROUBLESHOOTING.md
Development:        DEVELOPMENT.md
```

### Deployment
```
Container:          Dockerfile
Orchestration:      docker-compose.yml
Setup Script:       setup.sh (Linux/macOS) or setup.bat (Windows)
```

---

## Common Tasks

### Start Development
```bash
bun install          # Install dependencies
bun run dev         # Start with auto-reload
```

### Database
```bash
bun run prisma:generate    # Generate Prisma client
bun run prisma:migrate     # Run migrations
bun run prisma:studio      # View data in browser
```

### Testing APIs
```bash
# Get profile
curl http://localhost:8000/api/profile/123

# Get recent plays
curl http://localhost:8000/api/plays/recent?userId=123

# Compare scores
curl -X POST http://localhost:8000/api/scores/compare \
  -H "Content-Type: application/json" \
  -d '{"beatmapId":"123","userIds":"1,2,3"}'
```

### Docker Deployment
```bash
docker build -t ohelper .              # Build image
docker-compose up -d                   # Start services
docker-compose logs -f bot             # View logs
docker-compose down                    # Stop services
```

---

## Notification Template Variables

```
{player}        Player username
{map}           Beatmap title
{accuracy}      Play accuracy (%)
{pp}            Performance points
{grade}         Letter grade (S, A, B, etc)
{combo}         Max combo
{score}         Raw score
{mods}          Mods used
{rank}          New rank (for rank_up)
```

### Example Template
```
🎉 {player} just FC'd {map} with {accuracy}% accuracy! {pp}pp
```

---

## Tracking Configuration

### Performance Filters
```bash
# Only 200+ pp plays
/tracking add username minpp=200

# Only 95%+ accuracy
/tracking add username minaccuracy=95

# Both filters
/tracking add username minpp=150 minaccuracy=90
```

### Check Intervals
```bash
# Frequent (5 min) - High API usage
/settings tracking-interval 5

# Moderate (15 min)
/settings tracking-interval 15

# Minimal (60 min) - Low API usage
/settings tracking-interval 60
```

---

## Debugging Commands

### Check Status
```bash
# API health
curl http://localhost:8000/health

# Database connection
psql $DATABASE_URL -c "SELECT 1;"

# Process status
ps aux | grep bun
```

### View Logs
```bash
# Real-time logs
bun run dev

# Filter logs
bun run dev | grep "ERROR"

# Save to file
bun run dev > bot.log 2>&1
```

### Database Inspection
```bash
# Open Prisma Studio
bun run prisma:studio

# Query database
psql $DATABASE_URL
```

---

## Error Solutions

| Error | Solution |
|-------|----------|
| `EADDRINUSE` | Port in use, change `API_PORT` or kill process |
| `ECONNREFUSED` | Database not running, start PostgreSQL |
| `No token` | Set `DISCORD_TOKEN` in `.env` |
| `Unauthorized` | Token expired, regenerate in Discord Portal |
| `Migration failed` | Run `bun run prisma:reset` (dev only) |
| `Command not found` | Restart bot, refresh slash commands |
| `No permissions` | Check bot role hierarchy and permissions |
| `Rate limited` | Wait a bit, increase check intervals |

---

## Performance Tips

```bash
# Monitor resource usage
top | grep bun

# Check query performance
bun run prisma:studio

# Increase memory limit
NODE_OPTIONS="--max-old-space-size=2048" bun run start

# Enable debug logging
DEBUG=* bun run dev
```

---

## Useful Links

- [Discord Developer Portal](https://discord.com/developers)
- [osu! API Documentation](https://osu.ppy.sh/docs)
- [Discord.js Docs](https://discord.js.org/)
- [Prisma Documentation](https://www.prisma.io/docs/)
- [PostgreSQL Documentation](https://www.postgresql.org/docs/)

---

## Quick Checklist

### Before Going Live
- [ ] Set valid `DISCORD_TOKEN`
- [ ] Configure PostgreSQL with correct credentials
- [ ] Set osu! API credentials
- [ ] Test bot in test server
- [ ] Verify all commands work
- [ ] Test notifications
- [ ] Test tracking
- [ ] Review logs for errors

### Deployment
- [ ] Build Docker image
- [ ] Set environment variables
- [ ] Initialize database migrations
- [ ] Start bot and verify online
- [ ] Test all features
- [ ] Set up monitoring
- [ ] Document configuration

---

## Support

**Quick help**: Check TROUBLESHOOTING.md
**Setup questions**: See SETUP_GUIDE.md
**API questions**: See API_DOCUMENTATION.md
**Development**: See DEVELOPMENT.md

---

**Last Updated**: 2026-01-29
**Version**: 1.0.0
