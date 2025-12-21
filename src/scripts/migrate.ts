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