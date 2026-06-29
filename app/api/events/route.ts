import { NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import { Event } from '@/models/schemas';
import { verifyToken } from '@/lib/auth';
import { cookies } from 'next/headers';

export async function GET(request: Request) {
  try {
    await dbConnect();
    const { searchParams } = new URL(request.url);
    const isAdminMode = searchParams.get('admin') === 'true';

    if (isAdminMode) {
      // Check admin authorization
      const cookieStore = await cookies();
      const token = cookieStore.get('admin_token')?.value;
      if (!token || !verifyToken(token)) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }
      const events = await Event.find({}).sort({ date: -1 });
      return NextResponse.json(events);
    } else {
      // Return only active events for customer
      const events = await Event.find({ isActive: true }).sort({ date: -1 });
      return NextResponse.json(events);
    }
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    await dbConnect();
    const cookieStore = await cookies();
    const token = cookieStore.get('admin_token')?.value;
    if (!token || !verifyToken(token)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { name, date, isActive, tagline, note, requirePayment, showImages, showDescriptions, backgroundUrl, useFrostedGlass } = await request.json();
    if (!name || !date) {
      return NextResponse.json({ error: 'Missing name or date' }, { status: 400 });
    }

    const newEvent = await Event.create({
      name,
      date: new Date(date),
      isActive: isActive !== undefined ? isActive : true,
      tagline: tagline || '',
      note: note || '',
      requirePayment: requirePayment !== undefined ? requirePayment : true,
      showImages: showImages !== undefined ? showImages : true,
      showDescriptions: showDescriptions !== undefined ? showDescriptions : true,
      backgroundUrl: backgroundUrl || '',
      useFrostedGlass: useFrostedGlass !== undefined ? useFrostedGlass : false,
    });

    return NextResponse.json(newEvent, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
