import { NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import { Cart, CartItem } from '@/models/schemas';
import { pusherServerTrigger } from '@/lib/pusher';

export async function POST(request: Request) {
  try {
    await dbConnect();
    const { joinCode, name, sessionId } = await request.json();

    if (!joinCode || !name || !sessionId) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const code = joinCode.toUpperCase();
    const cart = await Cart.findOne({ joinCode: code });

    if (!cart) {
      return NextResponse.json({ error: 'Cart not found' }, { status: 404 });
    }

    // Check expiration
    if (cart.status === 'expired' || cart.expiresAt < new Date()) {
      cart.status = 'expired';
      await cart.save();
      // Cleanup items
      await CartItem.deleteMany({ cartId: cart._id });
      return NextResponse.json({ error: 'This cart has expired' }, { status: 410 });
    }

    if (cart.status === 'paid') {
      return NextResponse.json({ error: 'This cart is already checked out and paid' }, { status: 400 });
    }

    // Add member if not already added
    const memberExists = cart.members.some((m) => m.sessionId === sessionId);
    if (!memberExists) {
      cart.members.push({ name, sessionId });
      await cart.save();
    } else {
      // Update name if sessionId matches but name is updated
      const memberIndex = cart.members.findIndex((m) => m.sessionId === sessionId);
      if (memberIndex !== -1 && cart.members[memberIndex].name !== name) {
        cart.members[memberIndex].name = name;
        await cart.save();
      }
    }

    // Trigger Pusher notification
    await pusherServerTrigger(`cart-${code}`, 'member-joined', {
      members: cart.members,
      joinedMember: { name, sessionId },
    });

    return NextResponse.json(cart);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
