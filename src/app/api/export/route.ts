import { NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Command from '@/models/Command';

export async function GET() {
  try {
    await connectDB();
    const commands = await Command.find().sort({ createdAt: -1 });
    
    return new NextResponse(JSON.stringify(commands, null, 2), {
      headers: {
        'Content-Type': 'application/json',
        'Content-Disposition': 'attachment; filename=commands.json',
      },
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
