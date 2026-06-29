import { NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import { Order, Cart } from '@/models/schemas';
import { cookies } from 'next/headers';

export async function GET() {
  try {
    await dbConnect();

    // Verify kitchen session password
    const cookieStore = await cookies();
    const kitchenPass = cookieStore.get('kitchen_pass')?.value;
    const expectedPass = process.env.KITCHEN_PASSWORD || 'kitchen123';

    if (kitchenPass !== expectedPass) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Fetch active orders (confirmed, preparing)
    // We can also fetch delivered orders if we want, but active queue is standard.
    const orders = await Order.find({
      status: { $in: ['pending', 'confirmed', 'preparing'] }
    }).sort({ createdAt: 1 });

    // For each order, we will populate the table location and joinCode from the Cart
    const enrichedOrders = await Promise.all(
      orders.map(async (order) => {
        const cart = await Cart.findById(order.cartId);
        return {
          ...order.toObject(),
          tableLocation: cart ? cart.tableLocation : 'Unknown',
          joinCode: cart ? cart.joinCode : 'N/A'
        };
      })
    );

    return NextResponse.json(enrichedOrders);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
