# o!helper - API Documentation

## Base URL
```
http://localhost:8000/api
```

## Authentication
Currently using Guild ID in query/body parameters. Future implementations should include OAuth2.

## Response Format

All successful responses:
```json
{
    "success": true,
    "data": {},
    "message": "Optional message"
}
```

Error responses:
```json
{
    "error": "Error message",
    "details": "Additional details"
}
```

## Endpoints

### Health Check
```
GET /health
```

Returns API status and timestamp.

---

## Profile Endpoints

### Get User Profile
```
GET /api/profile/:userId
```

**Parameters:**
- `userId` (string, required) - osu! user ID or username

**Response:**
```json
{
    "success": true,
    "data": {
        "user_id": 1,
        "username": "Example User",
        "global_rank": 5000,
        "country_rank": 500,
        "pp": 5000,
        "accuracy": 94.5,
        "level": 100,
        "avatar_url": "https://a.ppy.sh/1"
    }
}
```

### Compare Users
```
GET /api/profile/compare?userId1=123&userId2=456
```

**Parameters:**
- `userId1` (string, required) - First user ID
- `userId2` (string, required) - Second user ID

---

## Plays Endpoints

### Get Recent Plays
```
GET /api/plays/recent?userId=123&limit=10
```

**Parameters:**
- `userId` (string, required) - osu! user ID
- `limit` (integer, optional) - Max 50, default 10

**Response:**
```json
{
    "success": true,
    "data": [
        {
            "id": 1,
            "beatmap_id": 123,
            "score": 1000000,
            "accuracy": 98.5,
            "pp": 100,
            "rank": "S",
            "created_at": "2026-01-29T12:00:00Z"
        }
    ]
}
```

### Get Top Plays
```
GET /api/plays/top?userId=123&limit=10
```

**Parameters:**
- `userId` (string, required) - osu! user ID
- `limit` (integer, optional) - Max 100, default 10

---

## Beatmap Endpoints

### Get Beatmap Info
```
GET /api/beatmap/:beatmapId
```

**Parameters:**
- `beatmapId` (string, required) - Beatmap ID

**Response:**
```json
{
    "success": true,
    "data": {
        "id": 1,
        "title": "Example Beatmap",
        "artist": "Example Artist",
        "creator": "Example Mapper",
        "difficulty_rating": 5.5,
        "cs": 4.0,
        "ar": 9.0,
        "od": 8.0,
        "hp": 6.0,
        "bpm": 180,
        "length": 210,
        "max_combo": 500
    }
}
```

### Search Beatmaps
```
GET /api/beatmap/search?query=Artist&limit=10
```

**Parameters:**
- `query` (string, required) - Search term
- `limit` (integer, optional) - Max 50, default 10

---

## Score Endpoints

### Compare Scores on Beatmap
```
POST /api/scores/compare?beatmapId=123&userIds=1,2,3
```

**Query Parameters:**
- `beatmapId` (string, required)
- `userIds` (string, required) - Comma-separated user IDs

**Response:**
```json
{
    "success": true,
    "data": {
        "beatmapId": 123,
        "scores": [
            {
                "userId": 1,
                "username": "Player1",
                "score": 1000000,
                "accuracy": 98.5,
                "pp": 150
            }
        ]
    }
}
```

### Get User's Score on Beatmap
```
GET /api/scores/:userId/:beatmapId
```

**Parameters:**
- `userId` (string, required)
- `beatmapId` (string, required)

---

## Account Linking Endpoints

### Link Account
```
POST /api/link
Content-Type: application/json

{
    "discordId": "discord-user-id",
    "osuId": "osu-user-id",
    "osuUsername": "username"
}
```

**Response:**
```json
{
    "success": true,
    "message": "Account linked successfully",
    "data": {
        "discordId": "discord-id",
        "osuUsername": "username"
    }
}
```

### Unlink Account
```
POST /api/link/unlink
Content-Type: application/json

{
    "discordId": "discord-user-id"
}
```

### Get Linked Account
```
GET /api/link/:discordId
```

**Parameters:**
- `discordId` (string, required) - Discord user ID

---

## Notification Endpoints

### Get Guild Notifications
```
GET /api/notifications?guildId=123
```

**Parameters:**
- `guildId` (string, required)

**Response:**
```json
{
    "success": true,
    "data": [
        {
            "id": "1",
            "eventType": "FC",
            "messageTemplate": "...",
            "enabled": true,
            "channelId": "channel-123"
        }
    ]
}
```

### Update Notification Template
```
PUT /api/notifications/:eventType?guildId=123
Content-Type: application/json

{
    "messageTemplate": {
        "content": "{player} just FC'd {map}!"
    },
    "enabled": true,
    "channelId": "channel-id",
    "mentionRoleId": "role-id"
}
```

### Test Notification
```
POST /api/notifications/:eventType/test?guildId=123
```

Sends a test notification to preview the template.

---

## Tracking Endpoints

### Get Tracked Players
```
GET /api/tracking?guildId=123
```

**Parameters:**
- `guildId` (string, required)

### Add Tracked Player
```
POST /api/tracking
Content-Type: application/json

{
    "guildId": "123",
    "osuUserId": "456",
    "osuUsername": "username",
    "discordUserId": "789",
    "minPP": 0,
    "minAccuracy": 0
}
```

### Remove Tracked Player
```
DELETE /api/tracking/:osuUserId
Content-Type: application/json

{
    "guildId": "123"
}
```

### Update Tracked Player Settings
```
PUT /api/tracking/:osuUserId?guildId=123
Content-Type: application/json

{
    "minPP": 100,
    "minAccuracy": 95
}
```

---

## Settings Endpoints

### Get Guild Settings
```
GET /api/settings?guildId=123
```

**Response:**
```json
{
    "success": true,
    "data": {
        "guildId": "123",
        "prefix": "!",
        "embedColor": "#4052D9",
        "enableNotifications": true,
        "enableTracking": true,
        "trackingInterval": 10
    }
}
```

### Update Guild Settings
```
PUT /api/settings?guildId=123
Content-Type: application/json

{
    "prefix": "?",
    "embedColor": "#FF0000",
    "enableNotifications": true,
    "enableTracking": true,
    "trackingInterval": 15,
    "notificationChannelId": "channel-123",
    "defaultMentionRole": "role-123"
}
```

**Validation:**
- `prefix`: Max 10 characters
- `embedColor`: Valid hex code (#RRGGBB)
- `trackingInterval`: 5-60 minutes

---

## Error Codes

| Code | Message | Solution |
|------|---------|----------|
| 400 | Bad Request | Check required parameters |
| 404 | Not Found | Resource doesn't exist |
| 500 | Server Error | Try again or contact support |
| 429 | Too Many Requests | Rate limit exceeded, wait before retrying |

---

## Rate Limiting

Current limits (subject to change):
- 100 requests per minute per IP
- osu! API: Respect official rate limits

---

## Examples

### Fetch and display user profile with curl
```bash
curl -X GET "http://localhost:8000/api/profile/1?userId=123"
```

### Link account with curl
```bash
curl -X POST "http://localhost:8000/api/link" \
  -H "Content-Type: application/json" \
  -d '{
    "discordId": "discord-123",
    "osuId": "osu-456",
    "osuUsername": "playername"
  }'
```

### Get guild settings with curl
```bash
curl -X GET "http://localhost:8000/api/settings?guildId=guild-123"
```

---

## WebSocket (Future)

Planned WebSocket support for real-time notifications and live score tracking:

```javascript
const ws = new WebSocket('ws://localhost:8000/api/ws');

ws.addEventListener('message', (event) => {
    const data = JSON.parse(event.data);
    // Handle real-time notification
});
```

---

## Changelog

### v1.0.0 (Current)
- Initial API implementation
- Profile, plays, and beatmap endpoints
- Account linking system
- Notification management
- Player tracking
- Guild settings configuration
