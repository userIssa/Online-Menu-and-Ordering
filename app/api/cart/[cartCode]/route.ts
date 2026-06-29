import { NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import { Cart, CartItem } from '@/models/schemas';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ cartCode: string }> }
) {
  try {
    await dbConnect();
    const { cartCode } = await params;
    const code = cartCode.toUpperCase();

    const cart = await Cart.findOne({ joinCode: code }).populate('eventId');

    if (!cart) {
      return NextResponse.json({ error: 'Cart not found' }, { status: 404 });
    }

    // Check and enforce expiration
    if (cart.status === 'open' && cart.expiresAt < new Date()) {
      cart.status = 'expired';
      await cart.save();
      // Delete cart items
      await CartItem.deleteMany({ cartId: cart._id });
    }

    if (cart.status === 'expired') {
      return NextResponse.json({ cart, items: [], error: 'Cart has expired' });
    }

    // Fetch items in the cart
    const items = await CartItem.find({ cartId: cart._id }).populate('menuItemId');

    return NextResponse.json({ cart, items });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
