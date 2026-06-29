import { NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import { Cart, CartItem, Order, MenuItem } from '@/models/schemas';
import { pusherServerTrigger } from '@/lib/pusher';

const PAYSTACK_SECRET_KEY = process.env.PAYSTACK_SECRET_KEY;
const isMock = PAYSTACK_SECRET_KEY === 'mock' || !PAYSTACK_SECRET_KEY;

export async function GET(
  request: Request,
  { params }: { params: Promise<{ cartCode: string }> }
) {
  try {
    await dbConnect();
    const { cartCode } = await params;
    const code = cartCode.toUpperCase();

    const { searchParams } = new URL(request.url);
    const reference = searchParams.get('reference');

    if (!reference) {
      return NextResponse.json({ error: 'Missing reference' }, { status: 400 });
    }

    const cart = await Cart.findOne({ joinCode: code });
    if (!cart) {
      return NextResponse.json({ error: 'Cart not found' }, { status: 404 });
    }

    // Check if order already exists for this reference (to prevent duplicate creation)
    const existingOrder = await Order.findOne({ paymentRef: reference });
    if (existingOrder) {
      return NextResponse.json({ success: true, orderId: existingOrder._id });
    }

    let isValid = false;
    let metadata: any = {};

    if (isMock) {
      // In mock mode, we assume reference is valid
      isValid = true;
      const type = searchParams.get('type') || 'full';
      const sessionId = searchParams.get('sessionId') || '';
      const amount = Number(searchParams.get('amount') || 0);

      metadata = {
        paymentType: type,
        sessionId,
        amount
      };
    } else {
      // Verify with Paystack API
      const response = await fetch(`https://api.paystack.co/transaction/verify/${reference}`, {
        headers: {
          Authorization: `Bearer ${PAYSTACK_SECRET_KEY}`,
        },
      });

      const data = await response.json();

      if (data.status && data.data.status === 'success') {
        isValid = true;
        metadata = data.data.metadata || {};
      }
    }

    if (!isValid) {
      return NextResponse.json({ error: 'Payment verification failed' }, { status: 400 });
    }

    const { paymentType, sessionId, amount } = metadata;
    const cartItems = await CartItem.find({ cartId: cart._id }).populate('menuItemId');

    if (cartItems.length === 0) {
      return NextResponse.json({ error: 'No items in cart' }, { status: 400 });
    }

    let order;

    if (paymentType === 'full') {
      // 1. One person paid for the whole cart
      const payerMember = cart.members.find((m) => m.sessionId === sessionId);
      const payerName = payerMember ? payerMember.name : 'Unknown';

      // Create snapshot of all items
      const itemsSnapshot = cartItems.map((item: any) => ({
        menuItemId: item.menuItemId._id.toString(),
        name: item.menuItemId.name,
        price: item.menuItemId.price,
        quantity: item.quantity,
        memberName: item.memberName,
        memberSessionId: item.memberSessionId
      }));

      // Create order
      order = await Order.create({
        cartId: cart._id,
        eventId: cart.eventId,
        paymentRef: reference,
        paymentType: 'full',
        paidBy: `${payerName} (Full Table)`,
        itemsSnapshot,
        totalAmount: amount,
        status: 'confirmed'
      });

      // Update cart status to paid
      cart.status = 'paid';
      await cart.save();

      // Clean up all cart items
      await CartItem.deleteMany({ cartId: cart._id });

      // Notify all members via Pusher that the cart is paid
      await pusherServerTrigger(`cart-${code}`, 'cart-paid', {
        orderId: order._id,
        paidBy: payerName
      });

      // Notify Kitchen of new order
      await pusherServerTrigger('kitchen', 'new-order', {
        orderId: order._id,
        tableLocation: cart.tableLocation,
        joinCode: cart.joinCode
      });

    } else {
      // 2. Individual payment: only pay for items belonging to sessionId
      const payerMember = cart.members.find((m) => m.sessionId === sessionId);
      const payerName = payerMember ? payerMember.name : 'Unknown';

      const memberItems = cartItems.filter((item) => item.memberSessionId === sessionId);
      if (memberItems.length === 0) {
        return NextResponse.json({ error: 'No items found for this member to pay' }, { status: 400 });
      }

      const itemsSnapshot = memberItems.map((item: any) => ({
        menuItemId: item.menuItemId._id.toString(),
        name: item.menuItemId.name,
        price: item.menuItemId.price,
        quantity: item.quantity,
        memberName: item.memberName,
        memberSessionId: item.memberSessionId
      }));

      // Create order for this individual member
      order = await Order.create({
        cartId: cart._id,
        eventId: cart.eventId,
        paymentRef: reference,
        paymentType: 'individual',
        paidBy: payerName,
        itemsSnapshot,
        totalAmount: amount,
        status: 'confirmed'
      });

      // Clean up paid items for this member
      await CartItem.deleteMany({ cartId: cart._id, memberSessionId: sessionId });

      // Check if all members have paid (i.e. no items left in the cart)
      const remainingItems = await CartItem.find({ cartId: cart._id }).populate('menuItemId');
      
      if (remainingItems.length === 0) {
        cart.status = 'paid';
        await cart.save();
        
        await pusherServerTrigger(`cart-${code}`, 'cart-paid', {
          orderId: order._id,
          paidBy: 'All members paid individually'
        });
      } else {
        // Broadcast the update with remaining items and notification
        await pusherServerTrigger(`cart-${code}`, 'cart-updated', {
          items: remainingItems,
          cartStatus: cart.status,
          memberPaid: payerName
        });
      }

      // Notify Kitchen of new order
      await pusherServerTrigger('kitchen', 'new-order', {
        orderId: order._id,
        tableLocation: cart.tableLocation,
        joinCode: cart.joinCode
      });
    }

    return NextResponse.json({ success: true, orderId: order._id });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
