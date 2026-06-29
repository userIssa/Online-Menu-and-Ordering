import { NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import { Order, Cart } from '@/models/schemas';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ orderId: string }> }
) {
  try {
    await dbConnect();
    const { orderId } = await params;

    const order = await Order.findById(orderId);
    if (!order) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    const cart = await Cart.findById(order.cartId);

    return NextResponse.json({
      order,
      tableLocation: cart ? cart.tableLocation : 'Unknown',
      joinCode: cart ? cart.joinCode : 'N/A'
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
