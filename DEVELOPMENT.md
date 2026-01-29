# o!helper - Development Guide

## Getting Started with Development

### Prerequisites
- Node.js 18+
- Bun runtime
- PostgreSQL 12+
- Git
- Code editor (VS Code recommended)

### Initial Setup

1. **Clone repository**
```bash
git clone https://github.com/SamTheDevDE/o-helper.git
cd o!helper
```

2. **Install dependencies**
```bash
bun install
```

3. **Create .env file**
```bash
cp .env.example .env
# Edit .env with your credentials
```

4. **Setup database**
```bash
bun run prisma:generate
bun run prisma:migrate
bun run prisma:studio  # View database in browser
```

5. **Start development server**
```bash
bun run dev  # Auto-reloads on changes
```

## Project Structure

```
src/
├── api/                          # REST API Server
│   ├── api.ts                   # Express app setup
│   ├── controllers/             # Business logic
│   │   ├── profileController.ts
│   │   ├── recentPlaysController.ts
│   │   ├── beatmapController.ts
│   │   ├── scoreController.ts
│   │   ├── linkController.ts
│   │   ├── notificationController.ts
│   │   ├── trackingController.ts
│   │   └── settingsController.ts
│   └── routes/                  # Express routes
│       ├── profile.ts
│       ├── plays.ts
│       ├── beatmap.ts
│       ├── scores.ts
│       ├── link.ts
│       ├── notifications.ts
│       ├── tracking.ts
│       └── settings.ts
│
├── commands/                     # Discord Commands
│   ├── slash/                   # Slash commands (/)
│   │   ├── profile.ts
│   │   ├── recent.ts
│   │   ├── beatmap.ts
│   │   ├── top.ts
│   │   ├── compare.ts
│   │   ├── link.ts
│   │   ├── notifications.ts
│   │   ├── tracking.ts
│   │   └── settings.ts
│   └── message/                 # Message commands (!)
│       ├── osu/
│       ├── misc/
│       ├── moderation/
│       └── developer/
│
├── events/                       # Discord Events
│   ├── client/
│   │   ├── ClientReady.ts
│   │   ├── InteractionCreate.ts
│   │   ├── MessageCreate.ts
│   │   └── MessageTrigger.ts
│   └── guild/
│       └── guildCreate.ts
│
├── services/                     # Core Services
│   ├── EmbedService.ts          # Embed generation
│   ├── OsuService.ts            # osu! API integration
│   ├── NotificationService.ts   # Notification handling
│   └── PlayerTrackingService.ts # Score tracking
│
├── classes/                      # Utility Classes
│   ├── Database.ts
│   ├── Logger.ts
│   └── Loader.ts
│
├── structures/                   # Base Classes
│   ├── Command.ts               # Message command base
│   └── SlashCommand.ts          # Slash command base
│
├── utils/                        # Utilities
│   ├── Loader.ts
│   └── Paginator.ts
│
└── types/                        # TypeScript Definitions
    ├── client.d.ts
    ├── command.d.ts
    ├── config.d.ts
    ├── event.d.ts
    ├── interaction.d.ts
    └── trigger.d.ts

prisma/
├── schema.prisma               # Database schema
└── migrations/                 # Migration history
```

## Code Style & Standards

### TypeScript Configuration
- Strict mode enabled
- No implicit any
- Strict null checks
- Target: ES2020

### Naming Conventions
- **Classes**: PascalCase (e.g., `UserService`)
- **Functions**: camelCase (e.g., `fetchUserProfile()`)
- **Constants**: UPPER_SNAKE_CASE (e.g., `DEFAULT_TIMEOUT`)
- **Files**: camelCase for utilities, PascalCase for classes
- **Interfaces**: PascalCase with "I" prefix (e.g., `IUserProfile`)

### Code Quality
- Always use TypeScript strict mode
- Document complex logic with comments
- Use descriptive variable names
- Keep functions small and focused
- Follow DRY (Don't Repeat Yourself) principle

### Example Code

```typescript
// ✅ Good
interface IUserProfile {
    id: string;
    username: string;
    pp: number;
}

async function fetchUserProfile(userId: string): Promise<IUserProfile> {
    const user = await osuApi.getUser(userId);
    return {
        id: user.id,
        username: user.username,
        pp: user.statistics.pp
    };
}

// ❌ Avoid
async function f(u: any): Promise<any> {
    return osuApi.getUser(u);
}
```

## Adding a New Feature

### 1. Create Database Model
Edit `prisma/schema.prisma`:

```prisma
model NewFeature {
    id          String @id @default(cuid())
    guildId     String
    guild       Guild  @relation(fields: [guildId], references: [id])
    name        String
    
    createdAt   DateTime @default(now())
    updatedAt   DateTime @updatedAt
    
    @@index([guildId])
}
```

Run migration:
```bash
bun run prisma:migrate
```

### 2. Create API Controller
Create `src/api/controllers/newFeatureController.ts`:

```typescript
import { Request, Response } from 'express';
import Logger from '../../classes/Logger';

const logger = new Logger('NewFeatureController');

export async function getNewFeature(req: Request, res: Response) {
    try {
        const { id } = req.query;
        // Implementation
        res.json({ success: true, data: {} });
    } catch (error) {
        logger.error('Error:', error);
        res.status(500).json({ error: 'Failed to fetch' });
    }
}
```

### 3. Create API Routes
Create `src/api/routes/newFeature.ts`:

```typescript
import { Router } from 'express';
import { getNewFeature } from '../controllers/newFeatureController';

const router = Router();
router.get('/', getNewFeature);
export default router;
```

### 4. Register Routes
Update `src/api/api.ts`:

```typescript
import newFeatureRoutes from './routes/newFeature';
app.use('/api/newfeature', newFeatureRoutes);
```

### 5. Create Discord Command
Create `src/commands/slash/newfeature.ts`:

```typescript
import { SlashCommandBuilder, CommandInteraction } from 'discord.js';
import { SlashCommand } from '../../structures/SlashCommand';

export default class NewFeatureCommand extends SlashCommand {
    constructor() {
        super(new SlashCommandBuilder()
            .setName('newfeature')
            .setDescription('New feature description'));
    }

    async execute(interaction: CommandInteraction): Promise<void> {
        // Implementation
    }
}
```

## Testing

### Unit Testing
Create test files alongside source:

```typescript
// src/services/NewService.test.ts
import { describe, it, expect } from 'bun:test';
import { NewService } from './NewService';

describe('NewService', () => {
    it('should work correctly', () => {
        const service = new NewService();
        expect(service.method()).toBe(expected);
    });
});

// Run tests
bun test
```

### Integration Testing
Test API endpoints:

```typescript
// Integration test example
const response = await fetch('http://localhost:8000/api/newfeature');
const data = await response.json();
console.assert(data.success === true);
```

### Manual Testing
1. **Discord Commands**: Run in test server
2. **API Endpoints**: Use curl or Postman
3. **Database**: Check with Prisma Studio

```bash
# Test API endpoint
curl http://localhost:8000/api/newfeature

# Open Prisma Studio
bun run prisma:studio
```

## Logging

### Using Logger Class
```typescript
import Logger from '../classes/Logger';

const logger = new Logger('FeatureName');

logger.info('Information message');
logger.warn('Warning message');
logger.error('Error message', error);
logger.debug('Debug message');
```

### Log Levels
```bash
# Set log level
LOG_LEVEL=debug    # Verbose
LOG_LEVEL=info     # General info
LOG_LEVEL=warn     # Warnings only
LOG_LEVEL=error    # Errors only
```

## Performance Tips

### Database Optimization
1. **Add indexes** for frequently queried columns
   ```prisma
   @@index([guildId])
   @@unique([guildId, osuId])
   ```

2. **Use pagination** for large result sets
   ```typescript
   const items = await prisma.item.findMany({
       skip: (page - 1) * limit,
       take: limit
   });
   ```

3. **Select only needed fields**
   ```typescript
   const user = await prisma.user.findUnique({
       where: { id },
       select: { id: true, username: true } // Only these fields
   });
   ```

### API Optimization
1. **Implement caching**
   ```typescript
   const cache = new Map();
   if (cache.has(key)) return cache.get(key);
   ```

2. **Use connection pooling**
   ```env
   DATABASE_URL="postgresql://...?connection_limit=20"
   ```

3. **Batch API requests**
   ```typescript
   const users = await Promise.all(
       userIds.map(id => fetchUser(id))
   );
   ```

## Git Workflow

### Branch Naming
- `feature/description` - New features
- `fix/description` - Bug fixes
- `docs/description` - Documentation
- `refactor/description` - Code improvements

### Commit Messages
```
feat: Add new feature
fix: Fix bug in feature
docs: Update documentation
refactor: Improve code structure
test: Add tests for feature
```

### Pull Request Process
1. Create feature branch from `main`
2. Make changes and commit regularly
3. Push to GitHub
4. Create Pull Request
5. Address review comments
6. Merge when approved

## Debugging

### Enable Debug Mode
```bash
DEBUG=* bun run dev
```

### Debug Specific Service
```bash
DEBUG=NotificationService bun run dev
```

### Node Debugger
```bash
node --inspect-brk dist/startup.js
```

Then open Chrome: `chrome://inspect`

### Console Debugging
```typescript
// Log values
console.log('Variable:', variable);

// Log objects
console.table(array);

// Timing
console.time('operation');
// ... code ...
console.timeEnd('operation');

// Assertions
console.assert(condition, 'Error message');
```

## Documentation

### Code Comments
```typescript
/**
 * Fetch user profile from osu! API
 * @param userId - The osu! user ID or username
 * @returns Promise with user profile data
 * @throws Error if user not found
 */
async function getProfile(userId: string): Promise<IUserProfile> {
    // Implementation
}
```

### Updating Docs
- Update SETUP_GUIDE.md for user-facing features
- Update API_DOCUMENTATION.md for API changes
- Update README.md for major changes
- Add comments to complex code

## Building for Production

### Build TypeScript
```bash
bun run build
# or
tsc --outDir dist
```

### Optimize Docker Image
```bash
# Multi-stage build reduces image size
docker build --target production -t ohelper .
```

### Environment Variables
```env
NODE_ENV=production
API_PORT=3000
LOG_LEVEL=warn
DEBUG=false
```

## Common Development Tasks

### Add New Command
1. Create file in `src/commands/[slash|message]/`
2. Extend SlashCommand or Command class
3. Implement execute method
4. Export default class

### Add Database Field
1. Update `prisma/schema.prisma`
2. Run `bun run prisma:migrate`
3. Update TypeScript types
4. Update controllers/services

### Add New Service
1. Create file in `src/services/`
2. Extend from Logger if needed
3. Export default singleton or class
4. Document public methods

### Add New Event Handler
1. Create file in `src/events/[client|guild]/`
2. Implement execute method
3. Register in client loader
4. Handle errors gracefully

## Troubleshooting Development

### Changes Not Reflecting
```bash
# Restart development server
# or manually reload:
bun run dev
```

### Database Migration Issues
```bash
# Reset database (development only!)
bun run prisma:reset

# View migration status
bun run prisma:migrate
```

### Port Already in Use
```bash
# Kill process
lsof -ti:8000 | xargs kill -9

# Or use different port
API_PORT=9000 bun run dev
```

## Resources

### Links
- [Discord.js Documentation](https://discord.js.org/)
- [Prisma Documentation](https://www.prisma.io/docs/)
- [Express Documentation](https://expressjs.com/)
- [TypeScript Handbook](https://www.typescriptlang.org/docs/)
- [osu! API Documentation](https://osu.ppy.sh/docs)

### Related Files
- [SETUP_GUIDE.md](SETUP_GUIDE.md) - User setup
- [API_DOCUMENTATION.md](API_DOCUMENTATION.md) - API reference
- [CONFIGURATION.md](CONFIGURATION.md) - Configuration examples
- [TROUBLESHOOTING.md](TROUBLESHOOTING.md) - Common issues

---

**Have questions?** Check [TROUBLESHOOTING.md](TROUBLESHOOTING.md) or create an issue on GitHub.
