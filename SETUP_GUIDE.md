# o!helper - Discord osu! Bot Setup Guide

## Quick Start

### Prerequisites
- Node.js 18+ and Bun runtime
- PostgreSQL database
- Discord bot token
- osu! API credentials
- Administrator access to a Discord server

### Installation

1. **Clone the repository**
```bash
git clone <repository-url>
cd o!helper
```

2. **Install dependencies**
```bash
bun install
```

3. **Configure environment variables**
Create a `.env` file in the root directory:
```env
# Discord
DISCORD_TOKEN=your_bot_token

# Database
DATABASE_URL=postgresql://user:password@localhost:5432/ohelper

# osu! API
OSU_CLIENT_ID=your_client_id
OSU_CLIENT_SECRET=your_client_secret

# API Server
API_PORT=8000
API_HOST=localhost
```

4. **Set up database**
```bash
bun run prisma:migrate
```

5. **Generate Prisma Client**
```bash
bun run prisma:generate
```

6. **Start the bot**
```bash
bun run dev
```

## Configuration

### Server Setup

When the bot joins your server, it creates default settings:

```
Prefix: !
Embed Color: #4052D9 (Discord Blurple)
Notifications: Enabled
Tracking: Enabled (10 minute checks)
```

To modify settings, use the `/settings` command (requires Administrator permission).

#### Change Prefix
```
/settings prefix [new-prefix]
```
Example: `/settings prefix ?` changes prefix to `?`

#### Set Embed Color
```
/settings color [hex-code]
```
Example: `/settings color #FF0000` sets color to red

#### View Current Settings
```
/settings view
```

## Notification System

### Setup

1. **Set notification channel**
```
/notifications channel [#channel]
```

2. **Enable/disable notifications**
```
/notifications toggle [true/false]
```

3. **Test notification**
```
/notifications settings
```

### Event Types

Configurable notifications for:
- **FC** - Full Combo achievements
- **SS** - SS rank achievements
- **RANK_UP** - Player rank improvements
- **MEDAL** - New medals unlocked
- **NEW_SCORE** - New scores played
- **TOP_PLAY** - Score enters top plays

### Template Variables

Use these variables in custom notification templates:

```
{player}      - Player username
{map}         - Beatmap title
{accuracy}    - Play accuracy (%)
{pp}          - Performance points
{grade}       - Letter grade (S, A, B, etc)
{combo}       - Max combo
{score}       - Raw score
{mods}        - Mods used
{rank}        - New rank (for rank_up)
```

Example template:
```
🎉 {player} just got a Full Combo on {map} with {accuracy}% accuracy! {pp}pp
```

## Player Tracking

### Add a Player to Track

```
/tracking add [username] [@discord-user]
```

The bot will monitor this player and notify when:
- They set new top plays
- They get full combos
- They improve ranks
- Other configured events occur

### View Tracked Players
```
/tracking list
```

### Remove Player from Tracking
```
/tracking remove [username]
```

### Tracking Configuration

Adjust check intervals and performance filtering:

```
/settings (admin)
- Tracking interval: 5-60 minutes (default: 10)
- Min PP filter: Only notify above X pp
- Min accuracy filter: Only notify above X% accuracy
```

## Command Reference

### Profile Commands

#### View Profile
```
/profile [username]  - View osu! profile stats
!profile [username]  - Same as above
Aliases: !user, !stats
```

Shows:
- Global rank and country rank
- Performance points (pp)
- Accuracy
- Playcount and playtime
- Level

#### Top Plays
```
/top [username] [limit]  - View top plays (1-10)
!top [username] [limit]  - Same as above
Aliases: !t, !toppays
```

#### Recent Plays
```
/recent [username] [limit]  - View recent plays (1-10)
!recent [username]         - Same as above
Aliases: !r, !recents, !last
```

### Beatmap Commands

#### Beatmap Info
```
/beatmap [beatmap-id]  - Show beatmap details
!bm [beatmap-id]      - Same as above
Aliases: !beatmap, !map
```

Shows:
- Difficulty rating
- CS, AR, OD, HP values
- BPM and length
- Max combo
- Artist and mapper

#### Beatmap Search
```
/bmsearch [query]  - Search for beatmaps
!bmsearch [query]  - Same as above
Aliases: !search, !find
```

### Comparison Commands

#### Compare Scores
```
/compare [beatmap-id] [player1] [player2] [...]
!compare [beatmap-id] [player1] [player2]
```

Shows side-by-side score comparison:
- Raw score
- Accuracy
- Performance points
- Max combo
- Mods used

### Account Linking

#### Link Account
```
/link [osu-username]
!link [osu-username]
```

Links your Discord account to your osu! profile. Required for:
- Automatic profile lookups
- Personalized notifications
- Tracking without specifying username

#### Unlink Account
```
/unlink
!unlink
```

Removes the link between your Discord and osu! accounts.

### Admin Commands

#### Notifications Setup
```
/notifications settings     - View current config
/notifications channel      - Set notification channel
/notifications toggle       - Enable/disable notifications
```

#### Tracking Setup
```
/tracking add              - Add player to monitor
/tracking remove           - Stop monitoring player
/tracking list             - View all monitored players
```

#### Server Settings
```
/settings prefix           - Change command prefix
/settings color            - Set embed color
/settings view             - View all settings
```

## Mobile Support

All embeds are optimized for Discord mobile app:
- Responsive field layout
- Readable colors
- Compact information display
- Touch-friendly button design

## Error Handling

### Common Issues

**"User not found"**
- Check spelling of username
- Use `/link` to set default account

**"No notifications configured"**
- Run `/notifications channel [#channel]`
- Ensure bot has Send Messages permission

**"Tracking not working"**
- Verify tracking is enabled: `/settings view`
- Check notification channel is set
- Ensure bot has permission in notification channel

**"API unavailable"**
- osu! API might be temporarily down
- Check bot status with `/ping`
- Try again in a few minutes

## Bot Permissions

The bot requires these Discord permissions:

- **Read Messages/View Channels** - Access guild channels
- **Send Messages** - Send command responses
- **Embed Links** - Display embeds
- **Attach Files** - Send profile images/charts
- **Use External Emojis** - Animated reactions
- **Add Reactions** - Interactive components
- **Manage Messages** - Edit/delete bot messages (for pagination)

Grant with: `@o!helper (admin menu > Manage Roles > Permissions)`

## Database

### Migrations

Check migration status:
```bash
bun run prisma:migrate
```

Apply new migrations:
```bash
bun run prisma:migrate
```

Reset database (development only):
```bash
bun run prisma:migrate reset
```

### Viewing Data

Open Prisma Studio:
```bash
bun run prisma:studio
```

## Performance Tips

1. **Optimize tracking intervals** - Set to 15-30 minutes for large player lists
2. **Use filters** - Set minimum PP/accuracy to reduce notification spam
3. **Channel organization** - Use separate channels for different notification types
4. **Regular cleanups** - Remove inactive tracked players periodically

## Support & Troubleshooting

### Useful Links
- [osu! API Documentation](https://osu.ppy.sh/docs)
- [Discord.js Documentation](https://discord.js.org/)
- [Prisma Documentation](https://www.prisma.io/docs/)

### Getting Help
- Check bot logs: `stdout` stream
- Use `/help` for command information
- Report issues on GitHub

## Advanced Configuration

### Custom API Integration

Modify `src/services/OsuService.ts` to customize:
- API call timeouts
- Rate limiting
- Caching strategies
- Error handling

### Notification Templates

Edit `NotificationTemplate` records in database or via API:

```javascript
POST /api/notifications/:eventType
{
    "guildId": "guild-id",
    "eventType": "FC",
    "messageTemplate": {
        "content": "{player} just FC'd {map}! {pp}pp"
    },
    "enabled": true,
    "channelId": "channel-id",
    "mentionRoleId": "role-id"
}
```

### Custom Message Styles

Modify `src/services/EmbedService.ts` to:
- Change color schemes
- Add custom fields
- Adjust embed layout
- Add custom emojis

## Deployment

### Docker Deployment

```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY . .
RUN bun install
EXPOSE 8000
CMD ["bun", "run", "start"]
```

### Environment Variables for Production

```env
DISCORD_TOKEN=prod_token
DATABASE_URL=postgresql://prod-user:pwd@prod-host/prod-db
OSU_CLIENT_ID=prod_id
OSU_CLIENT_SECRET=prod_secret
NODE_ENV=production
API_PORT=3000
```

## License

This project is licensed under the MIT License. See LICENSE file for details.
