import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Item from '@/models/Item';
import { fail } from '@/lib/http';

const MAX_BYTES = 5_000_000;
const MAX_ITEMS = 2000;

export async function POST(request: NextRequest) {
  try {
    const raw = await request.text();
    if (Buffer.byteLength(raw) > MAX_BYTES) {
      return NextResponse.json({ error: 'File too large (max 5 MB)' }, { status: 413 });
    }
    const data = JSON.parse(raw);

    if (!Array.isArray(data)) {
      return NextResponse.json(
        { error: 'Invalid format: expected array' },
        { status: 400 }
      );
    }
    if (data.length > MAX_ITEMS) {
      return NextResponse.json({ error: `Too many items (max ${MAX_ITEMS})` }, { status: 413 });
    }
    await connectDB();

    // Auto-convert old commands to new format
    const items = data.map(item => ({
      type: item.type || 'command',
      title: item.title,
      content: item.content || item.command, // Support old 'command' field
      description: item.description,
      tags: item.tags || [],
      language: item.language,
      favorite: item.favorite || false,
    }));

    const inserted = await Item.insertMany(items, { ordered: false });
    
    return NextResponse.json({ 
      message: `Imported ${inserted.length} items` 
    });
  } catch (error) {
    return fail('import', error, 400, 'Import failed (check the file is a vault export)');
  }
}
