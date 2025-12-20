import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Command from '@/models/Command';

// GET all commands with optional search and tag filters
export async function GET(request: NextRequest) {
  try {
    await connectDB();

    const searchParams = request.nextUrl.searchParams;
    const search = searchParams.get('search');
    const tag = searchParams.get('tag');

    let query: any = {};

    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { command: { $regex: search, $options: 'i' } },
        { tags: { $regex: search, $options: 'i' } }
      ];
    }

    if (tag) {
      query.tags = tag;
    }

    const commands = await Command.find(query).sort({ createdAt: -1 });
    return NextResponse.json(commands);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// POST create new command
export async function POST(request: NextRequest) {
  try {
    await connectDB();

    const body = await request.json();
    const { title, command, tags } = body;

    if (!title || !command) {
      return NextResponse.json(
        { error: 'Title and command are required' },
        { status: 400 }
      );
    }

    const newCommand = await Command.create({
      title,
      command,
      tags: tags || [],
    });

    return NextResponse.json(newCommand, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}
