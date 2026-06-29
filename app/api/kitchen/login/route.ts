import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';

export async function POST(request: Request) {
  try {
    const { password } = await request.json();
    const expectedPassword = process.env.KITCHEN_PASSWORD || 'kitchen123';

    if (password === expectedPassword) {
      const cookieStore = await cookies();
      cookieStore.set('kitchen_pass', password, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: 1 * 24 * 60 * 60, // 1 day
        path: '/'
      });

      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: 'Invalid kitchen password' }, { status: 401 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
