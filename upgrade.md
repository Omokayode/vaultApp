# Upgrade Guide: Commands → Multi-Type Vault

This guide helps you upgrade from the basic command vault to support **commands**, **links**, and **scripts**.

## What's New

✨ **Three Item Types:**
- 📟 **Commands**: Shell commands (existing functionality)
- 🔗 **Links**: URLs with quick open
- 📝 **Scripts**: Full scripts with language support

✨ **New Features:**
- ⭐ Favorites
- 📝 Descriptions
- 🏷️ Type filtering
- 🌐 Language tags for scripts
- 🔗 Direct link opening

## Migration Steps

### Step 1: Backup Your Data

```bash
# Export your current commands
curl http://localhost:3000/api/export > backup-commands.json

# Or use the Export button in the UI
```

### Step 2: Update Files

Replace these files with the new versions:

1. **src/models/Item.ts** (replaces Command.ts)
2. **src/app/api/items/route.ts** (replaces commands/route.ts)
3. **src/app/api/items/[id]/route.ts** (replaces commands/[id]/route.ts)
4. **src/app/page.tsx** (updated UI)

### Step 3: Update API Routes

**Keep the old API for backward compatibility:**

Update `src/app/api/commands/route.ts` to redirect:

```typescript
import { NextRequest } from 'next/server';
import { GET as getItems, POST as postItems } from '../items/route';

export async function GET(request: NextRequest) {
  return getItems(request);
}

export async function POST(request: NextRequest) {
  return postItems(request);
}
```

Do the same for `src/app/api/commands/[id]/route.ts`

### Step 4: Data Migration Script

Create `src/scripts/migrate.ts`:

```typescript
import connectDB from '@/lib/mongodb';
import Item from '@/models/Item';

async function migrate() {
  await connectDB();
  
  // Check if migration needed
  const Command = require('@/models/Command').default;
  const oldCommands = await Command.find();
  
  if (oldCommands.length === 0) {
    console.log('No old commands to migrate');
    return;
  }
  
  // Migrate commands to items
  const items = oldCommands.map((cmd: any) => ({
    type: 'command',
    title: cmd.title,
    content: cmd.command,
    tags: cmd.tags || [],
    createdAt: cmd.createdAt,
    updatedAt: cmd.updatedAt,
  }));
  
  await Item.insertMany(items);
  console.log(`Migrated ${items.length} commands to items`);
  
  // Optionally: Drop old collection
  // await Command.collection.drop();
}

migrate().then(() => process.exit(0)).catch(err => {
  console.error(err);
  process.exit(1);
});
```

Run migration:

```bash
npx tsx src/scripts/migrate.ts
```

### Step 5: Rebuild and Deploy

```bash
# Local test
npm run build
npm start

# Docker deployment
docker-compose down
docker-compose build --no-cache
docker-compose up -d
```

### Step 6: Verify

1. Check that old commands are still accessible
2. Test adding new links
3. Test adding new scripts
4. Test favorites
5. Test filtering by type

## API Changes

### Old Endpoints (Still Work)
```
GET  /api/commands
POST /api/commands
GET  /api/commands/[id]
PUT  /api/commands/[id]
DELETE /api/commands/[id]
```

### New Endpoints (Recommended)
```
GET  /api/items?type=command&favorite=true
POST /api/items
GET  /api/items/[id]
PUT  /api/items/[id]
DELETE /api/items/[id]
```

## Usage Examples

### Adding a Command
```json
{
  "type": "command",
  "title": "Docker cleanup",
  "content": "docker system prune -af",
  "tags": ["docker", "cleanup"],
  "favorite": true
}
```

### Adding a Link
```json
{
  "type": "link",
  "title": "OpenFOAM Docs",
  "content": "https://www.openfoam.com/documentation",
  "description": "Official OpenFOAM documentation",
  "tags": ["openfoam", "docs"],
  "favorite": true
}
```

### Adding a Script
```json
{
  "type": "script",
  "title": "Backup Script",
  "content": "#!/bin/bash\ntar -czf backup-$(date +%Y%m%d).tar.gz /data",
  "description": "Daily backup automation",
  "tags": ["backup", "automation"],
  "language": "bash",
  "favorite": false
}
```

## Rollback

If you need to rollback:

1. Restore from backup:
```bash
curl -X POST http://localhost:3000/api/import \
  -H "Content-Type: application/json" \
  -d @backup-commands.json
```

2. Redeploy old version:
```bash
git checkout old-version
docker-compose down
docker-compose up -d --build
```

## Troubleshooting

### Migration Script Fails

If the migration script fails, manually migrate via the UI:
1. Export old commands
2. Edit JSON to add `"type": "command"` to each entry
3. Import back

### Old API Not Working

Make sure you kept the compatibility redirects in `/api/commands/`

### Data Not Showing

Check MongoDB:
```bash
docker exec -it command-vault-db mongosh
use commandvault
db.items.find().pretty()
```

## Support

If you encounter issues, check:
1. MongoDB logs: `docker logs command-vault-db`
2. App logs: `docker logs command-vault-nextjs`
3. Browser console for frontend errors
