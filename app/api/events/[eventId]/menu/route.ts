import { NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import { MenuItem } from '@/models/schemas';
import { verifyToken } from '@/lib/auth';
import { cookies } from 'next/headers';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ eventId: string }> }
) {
  try {
    await dbConnect();
    const { eventId } = await params;
    const { searchParams } = new URL(request.url);
    const isAdminMode = searchParams.get('admin') === 'true';

    let query: any = { eventId };

    if (isAdminMode) {
      // Check admin authorization
      const cookieStore = await cookies();
      const token = cookieStore.get('admin_token')?.value;
      if (!token || !verifyToken(token)) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }
    } else {
      // Return only available items for customer
      query.isAvailable = true;
    }

    const items = await MenuItem.find(query);
    return NextResponse.json(items);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ eventId: string }> }
) {
  try {
    await dbConnect();
    const { eventId } = await params;

    // Check admin authorization
    const cookieStore = await cookies();
    const token = cookieStore.get('admin_token')?.value;
    if (!token || !verifyToken(token)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { name, description, price, category, imageUrl, isAvailable } = body;

    if (!name || !description || price === undefined || !category) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const newItem = await MenuItem.create({
      name,
      description,
      price: Number(price),
      category,
      imageUrl: imageUrl || '/images/placeholder.jpg',
      eventId,
      isAvailable: isAvailable !== undefined ? isAvailable : true,
    });

    return NextResponse.json(newItem, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
