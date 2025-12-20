import { NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Command from '@/models/Command';

export async function GET() {
  try {
    await connectDB();
    const tags = await Command.distinct('tags');
    return NextResponse.json(tags.sort());
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
