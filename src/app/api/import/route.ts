import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Item from '@/models/Item';

export async function POST(request: NextRequest) {
  try {
    await connectDB();
    const data = await request.json();

    if (!Array.isArray(data)) {
      return NextResponse.json(
        { error: 'Invalid format: expected array' },
        { status: 400 }
      );
    }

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
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}
