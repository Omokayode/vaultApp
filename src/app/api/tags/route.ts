import { NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Item from '@/models/Item';
import { fail } from '@/lib/http';

export async function GET() {
  try {
    await connectDB();
    const tags = await Item.distinct('tags');
    return NextResponse.json(tags.sort());
  } catch (error) {
    return fail('tags', error);
  }
}
