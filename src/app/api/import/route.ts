import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Command from '@/models/Command';

export async function POST(request: NextRequest) {
  try {
    await connectDB();
    const commands = await request.json();

    if (!Array.isArray(commands)) {
      return NextResponse.json(
        { error: 'Invalid format: expected array' },
        { status: 400 }
      );
    }

    const inserted = await Command.insertMany(commands, { ordered: false });
    
    return NextResponse.json({ 
      message: `Imported ${inserted.length} commands` 
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}
