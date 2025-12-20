import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Command from '@/models/Command';

type Params = {
  params: Promise<{
    id: string;
  }>;
};

// GET single command
export async function GET(request: NextRequest, props: Params) {
  const params = await props.params;
  try {
    await connectDB();
    const command = await Command.findById(params.id);
    
    if (!command) {
      return NextResponse.json(
        { error: 'Command not found' },
        { status: 404 }
      );
    }
    
    return NextResponse.json(command);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// PUT update command
export async function PUT(request: NextRequest, props: Params) {
  const params = await props.params;
  try {
    await connectDB();
    const body = await request.json();
    const { title, command, tags } = body;
    
    const updated = await Command.findByIdAndUpdate(
      params.id,
      { title, command, tags, updatedAt: new Date() },
      { new: true, runValidators: true }
    );
    
    if (!updated) {
      return NextResponse.json(
        { error: 'Command not found' },
        { status: 404 }
      );
    }
    
    return NextResponse.json(updated);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}

// DELETE command
export async function DELETE(request: NextRequest, props: Params) {
  const params = await props.params;
  try {
    await connectDB();
    const deleted = await Command.findByIdAndDelete(params.id);
    
    if (!deleted) {
      return NextResponse.json(
        { error: 'Command not found' },
        { status: 404 }
      );
    }
    
    return NextResponse.json({ message: 'Command deleted' });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
