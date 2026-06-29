import { NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import { Order, Cart, Event } from '@/models/schemas';
import { verifyToken } from '@/lib/auth';
import { cookies } from 'next/headers';

export async function GET() {
  try {
    await dbConnect();

    // Check admin authorization
    const cookieStore = await cookies();
    const token = cookieStore.get('admin_token')?.value;
    if (!token || !verifyToken(token)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const orders = await Order.find({}).sort({ createdAt: -1 });

    const enrichedOrders = await Promise.all(
      orders.map(async (order) => {
        const cart = await Cart.findById(order.cartId);
        const event = await Event.findById(order.eventId);
        return {
          ...order.toObject(),
          tableLocation: cart ? cart.tableLocation : 'Unknown',
          joinCode: cart ? cart.joinCode : 'N/A',
          eventName: event ? event.name : 'Unknown Event'
        };
      })
    );

    return NextResponse.json(enrichedOrders);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
