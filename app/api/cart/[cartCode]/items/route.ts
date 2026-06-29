import { NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import { Cart, CartItem } from '@/models/schemas';
import { pusherServerTrigger } from '@/lib/pusher';

export async function POST(
  request: Request,
  { params }: { params: Promise<{ cartCode: string }> }
) {
  try {
    await dbConnect();
    const { cartCode } = await params;
    const code = cartCode.toUpperCase();

    const { menuItemId, quantity, sessionId, memberName, action } = await request.json();

    if (!menuItemId || quantity === undefined || !sessionId || !memberName) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const cart = await Cart.findOne({ joinCode: code });
    if (!cart) {
      return NextResponse.json({ error: 'Cart not found' }, { status: 404 });
    }

    if (cart.status !== 'open') {
      return NextResponse.json({ error: `Cart is not active (status: ${cart.status})` }, { status: 400 });
    }

    // Reset inactivity timer: 1 hour from now
    const newExpiresAt = new Date(Date.now() + 60 * 60 * 1000);
    cart.expiresAt = newExpiresAt;
    await cart.save();

    // Find existing item
    let cartItem = await CartItem.findOne({
      cartId: cart._id,
      memberSessionId: sessionId,
      menuItemId: menuItemId
    });

    if (action === 'remove') {
      if (cartItem) {
        if (cartItem.quantity > quantity) {
          cartItem.quantity -= quantity;
          cartItem.expiresAt = newExpiresAt;
          await cartItem.save();
        } else {
          await CartItem.findByIdAndDelete(cartItem._id);
        }
      }
    } else {
      // Add or Set action
      if (cartItem) {
        if (action === 'set') {
          cartItem.quantity = quantity;
        } else {
          cartItem.quantity += quantity;
        }
        cartItem.expiresAt = newExpiresAt;
        await cartItem.save();
      } else {
        cartItem = await CartItem.create({
          cartId: cart._id,
          memberSessionId: sessionId,
          memberName,
          menuItemId,
          quantity,
          expiresAt: newExpiresAt
        });
      }
    }

    // Sync all other cart items' expiration dates
    await CartItem.updateMany(
      { cartId: cart._id },
      { $set: { expiresAt: newExpiresAt } }
    );

    // Fetch the complete updated cart items list
    const updatedItems = await CartItem.find({ cartId: cart._id }).populate('menuItemId');

    // Notify other members of the cart
    await pusherServerTrigger(`cart-${code}`, 'cart-updated', {
      items: updatedItems,
      cartStatus: cart.status,
      expiresAt: cart.expiresAt
    });

    return NextResponse.json({ success: true, items: updatedItems });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
