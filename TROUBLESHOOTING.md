# o!helper - Troubleshooting Guide

## Common Issues and Solutions

### Bot Connection Issues

#### Bot Doesn't Come Online
**Problem**: Bot appears offline after starting

**Solutions**:
1. Check bot token is correct in `.env`
   ```bash
   # Verify token format: usually starts with "Mzk..."
   echo $DISCORD_TOKEN
   ```

2. Verify token hasn't been regenerated in Discord Developer Portal
   - Go to Discord Developer Portal
   - Select your application
   - Copy the token again and update `.env`

3. Check for permission issues
   - Ensure bot has "Send Messages" permission
   - Check if bot is muted in any channels

4. Review logs for errors
   ```bash
   bun run dev  # Look for error messages
   ```

#### "Unauthorized" Error
**Problem**: Getting 401 Unauthorized when trying to connect

**Solutions**:
- Token is invalid or expired
- Regenerate token in Discord Developer Portal
- Update `.env` with new token
- Restart bot

#### Connection Timeout
**Problem**: Bot connects then immediately disconnects

**Solutions**:
1. Check internet connectivity
2. Verify Discord servers are accessible
3. Check firewall/proxy settings
4. Increase connection timeout in code:
   ```typescript
   client.options.ws = { handshakeTimeout: 60000 };
   ```

### Database Connection Issues

#### "ECONNREFUSED" - Database Connection Failed
**Problem**: Cannot connect to PostgreSQL database

**Solutions**:

1. **Database not running**
   ```bash
   # Check if PostgreSQL is running
   pg_isready -h localhost -p 5432
   
   # Start PostgreSQL (macOS with Homebrew)
   brew services start postgresql
   
   # Start PostgreSQL (Linux)
   sudo systemctl start postgresql
   ```

2. **Wrong connection string**
   ```bash
   # Verify DATABASE_URL format in .env
   # Should be: postgresql://user:password@host:port/database
   
   # Test connection
   psql postgresql://user:password@localhost:5432/ohelper
   ```

3. **Database doesn't exist**
   ```bash
   # Create database if missing
   createdb ohelper
   
   # Or with password:
   PGPASSWORD=password createdb -U user ohelper
   ```

4. **Wrong credentials**
   - Verify username and password in DATABASE_URL
   - Check PostgreSQL user exists: `psql -U postgres -l`
   - Reset password if needed:
     ```bash
     sudo -u postgres psql
     # Inside psql:
     ALTER USER ohelper WITH PASSWORD 'newpassword';
     ```

#### "Migration Failed" Error
**Problem**: Prisma migration fails

**Solutions**:
1. Check migration status
   ```bash
   bun run prisma:status
   ```

2. Reset database (development only!)
   ```bash
   bun run prisma:reset
   ```

3. Manually apply migrations
   ```bash
   bun run prisma:migrate
   ```

4. Check for conflicting migrations
   - Review files in `prisma/migrations/`
   - Check database schema doesn't conflict

### API Issues

#### API Port Already in Use
**Problem**: "Error: listen EADDRINUSE: address already in use :::8000"

**Solutions**:
1. Change API port
   ```bash
   API_PORT=9000 bun run dev
   ```

2. Kill process using port 8000
   ```bash
   # On Windows
   netstat -ano | findstr :8000
   taskkill /PID <PID> /F
   
   # On macOS/Linux
   lsof -ti:8000 | xargs kill -9
   ```

3. Check what's using the port
   ```bash
   # macOS/Linux
   sudo lsof -i :8000
   
   # Windows
   netstat -ano | grep 8000
   ```

#### "CORS Error" When Fetching
**Problem**: Cross-origin request blocked

**Solutions**:
1. Enable CORS in API server
   ```env
   API_CORS=*
   ```

2. Or specify allowed origins
   ```env
   API_CORS=https://example.com,https://app.example.com
   ```

3. Check CORS middleware is configured in `src/api/api.ts`

#### Slow API Responses
**Problem**: API endpoints take 5+ seconds to respond

**Solutions**:
1. Check database connection
   ```bash
   # Test query speed
   time bun run prisma studio
   ```

2. Add database indexes
   ```sql
   CREATE INDEX idx_guild_id ON guild_settings(guild_id);
   ```

3. Increase connection pool size
   ```env
   DATABASE_URL="postgresql://...?connection_limit=20"
   ```

### osu! API Issues

#### "Invalid OAuth Credentials"
**Problem**: Bot can't authenticate with osu! API

**Solutions**:
1. Verify credentials in `.env`
   ```env
   OSU_CLIENT_ID=12345
   OSU_CLIENT_SECRET=your_secret_here
   ```

2. Check if credentials are still valid in osu! settings
   - Login to osu!
   - Go to Account Settings → API
   - Regenerate credentials if needed

3. Check for typos in credentials
   - Copy directly from osu! settings
   - Don't include quotes or spaces

#### "Rate Limited" by osu! API
**Problem**: Getting 429 Too Many Requests

**Solutions**:
1. Reduce API call frequency
   - Increase tracking interval (10-30 minutes)
   - Implement caching

2. Implement exponential backoff
   ```typescript
   // Retry failed requests with delay
   ```

3. Check for unnecessary API calls
   - Review `OsuService` for duplicate queries
   - Cache frequently accessed data

#### "No data for user"
**Problem**: User not found in osu! API

**Solutions**:
1. Verify username is spelled correctly
   - Case-sensitive check
   - No typos or spaces

2. User might not exist
   - Check on https://osu.ppy.sh/users

3. Try using user ID instead of username
   ```bash
   /profile 1234567
   ```

### Command Issues

#### Commands Not Responding
**Problem**: Slash commands appear in Discord but don't respond

**Solutions**:
1. Ensure bot has "Use Slash Commands" permission
   - Right-click bot role → Manage Role → Permissions
   - Enable "Use Application Commands"

2. Refresh slash commands
   ```bash
   # Delete and re-register commands
   bun run prisma:reset  # development only
   ```

3. Check command structure
   ```typescript
   // Verify SlashCommand extends SlashCommandBuilder
   new SlashCommandBuilder()
       .setName('profile')
       .setDescription('View profile')
   ```

4. Check for execution errors
   - Look at console output for stack traces
   - Add try-catch blocks

#### Message Commands Not Working
**Problem**: `!command` doesn't work

**Solutions**:
1. Verify prefix is correct
   ```bash
   /settings view  # Check current prefix
   ```

2. Check bot has permission to read messages
   - Role permissions
   - Channel-specific overrides

3. Message intents enabled
   - Check bot has `MessageContent` intent enabled
   - Verify in Discord Developer Portal

4. Command files in correct directory
   - Should be in `src/commands/message/`
   - Properly exported

#### Command Permissions Not Working
**Problem**: Non-admin can use admin commands

**Solutions**:
1. Check permission checks in command code
   ```typescript
   if (!interaction.memberPermissions.has('Administrator')) {
       return; // Reject command
   }
   ```

2. Verify bot's permission level
   - Admin commands require admin role
   - Check role hierarchy

### Notification Issues

#### Notifications Not Sending
**Problem**: No notifications appear in Discord

**Solutions**:
1. Check if notifications are enabled
   ```bash
   /notifications settings
   ```

2. Verify notification channel is set
   ```bash
   /settings view
   ```

3. Check bot permissions in notification channel
   - Send Messages
   - Embed Links
   - View Channel

4. Check notification templates are enabled
   ```sql
   SELECT * FROM notification_template WHERE guild_id = 'your_guild_id' AND enabled = true;
   ```

5. Test with manual notification
   ```bash
   /notifications test
   ```

#### Template Variables Not Substituting
**Problem**: Notification shows `{player}` instead of actual player name

**Solutions**:
1. Check template syntax
   - Must be: `{variable_name}` (with curly braces)
   - Case-sensitive

2. Verify variable name matches
   - `{player}` not `{playerName}` or `{username}`
   - See [CONFIGURATION.md](CONFIGURATION.md) for all variables

3. Check template is valid JSON
   - Use JSON validator if unsure

#### Role/User Mentions Not Working
**Problem**: Mentions configured but no ping in notification

**Solutions**:
1. Verify role/user IDs are correct
   ```bash
   # Get role ID: Right-click role → Copy Role ID
   # Get user ID: Right-click user → Copy User ID
   ```

2. Check bot has permission to mention
   - "Mention @everyone, @here, and All Roles"
   - Role is below bot's role in hierarchy

3. Role might be set to not mentionable
   - Edit role → Uncheck "Display role separately"

### Tracking Issues

#### Tracked Players Not Updating
**Problem**: No new scores detected for tracked players

**Solutions**:
1. Check tracking is enabled
   ```bash
   /settings view
   ```

2. Verify tracking interval
   ```bash
   /settings view
   # Should be 5-60 minutes
   ```

3. Check if players are actually active
   - Visit osu! profile
   - Confirm they've played recently

4. Check tracking database
   ```sql
   SELECT * FROM tracked_player WHERE guild_id = 'your_guild_id' AND is_active = true;
   ```

5. Review bot logs for errors
   ```bash
   bun run dev
   ```

#### High API Usage from Tracking
**Problem**: API calls are excessive

**Solutions**:
1. Increase tracking interval
   ```bash
   /settings tracking-interval 30
   ```

2. Remove inactive tracked players
   ```bash
   /tracking remove username
   ```

3. Add performance filters
   ```bash
   /tracking add username minpp=200
   ```

4. Implement caching in OsuService
   - Cache user profiles for 5-10 minutes
   - Reduce duplicate API calls

### Performance Issues

#### Bot Freezes/Crashes
**Problem**: Bot stops responding or disconnects

**Solutions**:
1. Check memory usage
   ```bash
   # macOS/Linux
   top | grep node
   
   # Windows
   tasklist | findstr node
   ```

2. Increase memory limit
   ```bash
   NODE_OPTIONS="--max-old-space-size=2048" bun run start
   ```

3. Disable debug logging
   ```env
   DEBUG=false
   LOG_LEVEL=info
   ```

4. Check for memory leaks
   - Review event listener cleanup
   - Check interval timeouts are cleared

#### High CPU Usage
**Problem**: Bot using excessive CPU

**Solutions**:
1. Check for infinite loops
   - Review recent code changes
   - Look for blocking operations

2. Optimize database queries
   - Add indexes to frequently queried columns
   - Use pagination for large result sets

3. Reduce tracking frequency
   - Increase tracking interval

### Logging and Debugging

#### Enable Debug Logging
```bash
DEBUG=* bun run dev
```

#### Check Specific Service Logs
```env
DEBUG=NotificationService,PlayerTrackingService
```

#### Log to File
```bash
bun run dev > bot.log 2>&1
```

#### Tail Live Logs
```bash
tail -f bot.log
```

## Getting Help

If these solutions don't work:

1. **Check the logs carefully**
   - Look for stack traces
   - Note any error codes

2. **Search existing issues**
   - GitHub Issues
   - Discord server

3. **Create detailed issue report**
   - Include error message
   - Provide bot version
   - List steps to reproduce
   - Share relevant log excerpts (redact secrets!)

4. **Contact support**
   - Discord community server
   - GitHub discussions

## Useful Debugging Commands

```bash
# Check Node/Bun version
node --version
bun --version

# Test database connection
psql $DATABASE_URL -c "SELECT 1;"

# List running processes
ps aux | grep bun

# Check available disk space
df -h

# Monitor system resources
watch -n 1 free -h

# View bot logs with filter
grep "ERROR\|WARN" bot.log
```

---

**Still stuck?** Please provide:
- Full error message
- Steps to reproduce
- Bot version and environment
- Relevant logs (with secrets removed)

See [SETUP_GUIDE.md](SETUP_GUIDE.md) or [API_DOCUMENTATION.md](API_DOCUMENTATION.md) for more information.
