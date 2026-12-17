import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Item from '@/models/Item';
import { escapeRegex, fail } from '@/lib/http';

// GET all items with optional filters
export async function GET(request: NextRequest) {
  try {
    await connectDB();

    const searchParams = request.nextUrl.searchParams;
    const search = searchParams.get('search');
    const tag = searchParams.get('tag');
    const type = searchParams.get('type');
    const favorite = searchParams.get('favorite');

    let query: any = {};

    if (search) {
      const rx = escapeRegex(search.slice(0, 200));
      query.$or = [
        { title: { $regex: rx, $options: 'i' } },
        { content: { $regex: rx, $options: 'i' } },
        { description: { $regex: rx, $options: 'i' } },
        { tags: { $regex: rx, $options: 'i' } }
      ];
    }

    if (tag) {
      query.tags = tag;
    }

    if (type) {
      query.type = type;
    }

    if (favorite === 'true') {
      query.favorite = true;
    }

    const items = await Item.find(query).sort({ createdAt: -1 });
    return NextResponse.json(items);
  } catch (error) {
    return fail('items GET', error);
  }
}

// POST create new item
export async function POST(request: NextRequest) {
  try {
    await connectDB();

    const body = await request.json();
    const { type, title, content, description, tags, language, favorite } = body;

    if (!title || !content) {
      return NextResponse.json(
        { error: 'Title and content are required' },
        { status: 400 }
      );
    }

    const newItem = await Item.create({
      type: type || 'command',
      title,
      content,
      description,
      tags: tags || [],
      language,
      favorite: favorite || false,
    });

    return NextResponse.json(newItem, { status: 201 });
  } catch (error) {
    return fail('items POST', error, 400, 'Could not save item');
  }
}