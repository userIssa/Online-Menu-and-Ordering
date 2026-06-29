import { NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import { Cart } from '@/models/schemas';

function generateJoinCode(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

export async function POST(request: Request) {
  try {
    await dbConnect();
    const { name, tableLocation, eventId, sessionId } = await request.json();

    if (!name || !tableLocation || !eventId || !sessionId) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // Generate unique 6-character join code
    let joinCode = generateJoinCode();
    let codeExists = await Cart.findOne({ joinCode });
    while (codeExists) {
      joinCode = generateJoinCode();
      codeExists = await Cart.findOne({ joinCode });
    }

    const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour expiration

    const newCart = await Cart.create({
      joinCode,
      tableLocation,
      eventId,
      members: [{ name, sessionId }],
      status: 'open',
      expiresAt,
      createdBy: sessionId,
    });

    return NextResponse.json(newCart, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
