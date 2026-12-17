import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Clip, { CLIP_MAX_BYTES } from '@/models/Clip';
import { fail } from '@/lib/http';

export const dynamic = 'force-dynamic';

// GET /api/clip          → the latest clip as plain text (204 if none) — for `clip` in a terminal
// GET /api/clip?list=20  → the latest N clips as JSON — for the web page
export async function GET(request: NextRequest) {
  try {
    await connectDB();
    const list = request.nextUrl.searchParams.get('list');
    if (list !== null) {
      const n = Math.min(Math.max(parseInt(list, 10) || 20, 1), 100);
      const clips = await Clip.find().sort({ createdAt: -1 }).limit(n);
      return NextResponse.json(clips);
    }
    const latest = await Clip.findOne().sort({ createdAt: -1 });
    if (!latest) return new NextResponse(null, { status: 204 });
    return new NextResponse(latest.content, {
      headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' },
    });
  } catch (error) {
    return fail('clip GET', error);
  }
}

// POST /api/clip — body is the text itself (text/plain) or JSON {"content": "..."}
export async function POST(request: NextRequest) {
  try {
    const raw = await request.text();
    if (Buffer.byteLength(raw) > CLIP_MAX_BYTES) {
      return NextResponse.json({ error: 'Clip too large (max 1 MB)' }, { status: 413 });
    }
    let content = raw;
    if ((request.headers.get('content-type') || '').includes('application/json')) {
      try { content = String(JSON.parse(raw).content ?? ''); } catch { content = ''; }
    }
    if (!content.trim()) return NextResponse.json({ error: 'Empty clip' }, { status: 400 });

    await connectDB();
    const source = (request.headers.get('x-clip-source') || 'web').slice(0, 64);
    const clip = await Clip.create({ content, source });
    return NextResponse.json(clip, { status: 201 });
  } catch (error) {
    return fail('clip POST', error, 400, 'Could not save clip');
  }
}
