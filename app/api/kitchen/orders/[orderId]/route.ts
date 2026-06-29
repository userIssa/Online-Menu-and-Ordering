import { NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import { Order, Cart } from '@/models/schemas';
import { pusherServerTrigger } from '@/lib/pusher';
import { cookies } from 'next/headers';

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ orderId: string }> }
) {
  try {
    await dbConnect();
    const { orderId } = await params;

    // Verify kitchen session password
    const cookieStore = await cookies();
    const kitchenPass = cookieStore.get('kitchen_pass')?.value;
    const expectedPass = process.env.KITCHEN_PASSWORD || 'kitchen123';

    if (kitchenPass !== expectedPass) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { status } = await request.json();
    if (!status || !['pending', 'confirmed', 'preparing', 'delivered'].includes(status)) {
      return NextResponse.json({ error: 'Invalid status' }, { status: 400 });
    }

    const order = await Order.findByIdAndUpdate(
      orderId,
      { $set: { status } },
      { new: true }
    );

    if (!order) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    // Broadcast status change to customer tracking page
    await pusherServerTrigger(`order-${orderId}`, 'status-updated', {
      status: order.status
    });

    // Broadcast to kitchen queue (for other active staff terminals)
    await pusherServerTrigger('kitchen', 'order-status-updated', {
      orderId,
      status: order.status
    });

    // When delivered: mark the associated cart as 'delivered' so customers
    // see a completion screen and are prompted to start a new cart.
    if (status === 'delivered') {
      const cart = await Cart.findByIdAndUpdate(
        order.cartId,
        { $set: { status: 'delivered' } },
        { new: true }
      );

      if (cart) {
        // Notify all members on the cart's Pusher channel
        await pusherServerTrigger(`cart-${cart.joinCode}`, 'cart-delivered', {
          orderId,
          tableLocation: cart.tableLocation,
        });
      }
    }

    return NextResponse.json(order);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
