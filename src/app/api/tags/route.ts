import { NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Item from '@/models/Item';

export async function GET() {
  try {
    await connectDB();
    const tags = await Item.distinct('tags');
    return NextResponse.json(tags.sort());
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
