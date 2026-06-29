import { NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import { Cart, CartItem, Order, Event } from '@/models/schemas';
import { pusherServerTrigger } from '@/lib/pusher';

const PAYSTACK_SECRET_KEY = process.env.PAYSTACK_SECRET_KEY;
const isMock = PAYSTACK_SECRET_KEY === 'mock' || !PAYSTACK_SECRET_KEY;

export async function POST(
  request: Request,
  { params }: { params: Promise<{ cartCode: string }> }
) {
  try {
    await dbConnect();
    const { cartCode } = await params;
    const code = cartCode.toUpperCase();

    const { paymentType, sessionId, email, amount } = await request.json();

    if (!paymentType || !sessionId || !email || !amount) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const cart = await Cart.findOne({ joinCode: code });
    if (!cart) {
      return NextResponse.json({ error: 'Cart not found' }, { status: 404 });
    }

    if (cart.status !== 'open') {
      return NextResponse.json({ error: 'This cart is no longer open for checkout' }, { status: 400 });
    }

    const origin = new URL(request.url).origin;
    const reference = `gen-${code}-${Date.now()}`;

    // Verify if payment is required for this event
    const event = await Event.findById(cart.eventId);
    const requirePayment = event?.requirePayment !== false;

    if (!requirePayment) {
      // Direct checkout bypass!
      const cartItems = await CartItem.find({ cartId: cart._id }).populate('menuItemId');
      if (cartItems.length === 0) {
        return NextResponse.json({ error: 'No items in cart' }, { status: 400 });
      }

      const payerMember = cart.members.find((m) => m.sessionId === sessionId);
      const payerName = payerMember ? payerMember.name : 'Unknown';
      let order;

      if (paymentType === 'full') {
        const itemsSnapshot = cartItems.map((item: any) => ({
          menuItemId: item.menuItemId._id.toString(),
          name: item.menuItemId.name,
          price: item.menuItemId.price,
          quantity: item.quantity,
          memberName: item.memberName,
          memberSessionId: item.memberSessionId
        }));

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

        cart.status = 'paid';
        await cart.save();

        await CartItem.deleteMany({ cartId: cart._id });

        await pusherServerTrigger(`cart-${code}`, 'cart-paid', {
          orderId: order._id,
          paidBy: payerName
        });

        await pusherServerTrigger('kitchen', 'new-order', {
          orderId: order._id,
          tableLocation: cart.tableLocation,
          joinCode: cart.joinCode
        });
      } else {
        const memberItems = cartItems.filter((item) => item.memberSessionId === sessionId);
        if (memberItems.length === 0) {
          return NextResponse.json({ error: 'No items found for this member to submit' }, { status: 400 });
        }

        const itemsSnapshot = memberItems.map((item: any) => ({
          menuItemId: item.menuItemId._id.toString(),
          name: item.menuItemId.name,
          price: item.menuItemId.price,
          quantity: item.quantity,
          memberName: item.memberName,
          memberSessionId: item.memberSessionId
        }));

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

        await CartItem.deleteMany({ cartId: cart._id, memberSessionId: sessionId });

        const remainingItems = await CartItem.find({ cartId: cart._id }).populate('menuItemId');
        if (remainingItems.length === 0) {
          cart.status = 'paid';
          await cart.save();

          await pusherServerTrigger(`cart-${code}`, 'cart-paid', {
            orderId: order._id,
            paidBy: 'All members submitted individually'
          });
        } else {
          await pusherServerTrigger(`cart-${code}`, 'cart-updated', {
            items: remainingItems,
            cartStatus: cart.status,
            memberPaid: payerName
          });
        }

        await pusherServerTrigger('kitchen', 'new-order', {
          orderId: order._id,
          tableLocation: cart.tableLocation,
          joinCode: cart.joinCode
        });
      }

      const successUrl = `${origin}/cart/${code}/payment-success?ref=${reference}`;
      return NextResponse.json({ authorization_url: successUrl, reference });
    }

    // If Paystack is Mock
    if (isMock) {
      const mockPaymentUrl = `${origin}/cart/${code}/mock-payment?ref=${reference}&type=${paymentType}&sessionId=${sessionId}&amount=${amount}`;
      return NextResponse.json({ authorization_url: mockPaymentUrl, reference });
    }

    // Call Paystack API
    const response = await fetch('https://api.paystack.co/transaction/initialize', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${PAYSTACK_SECRET_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email,
        amount: Math.round(amount * 100), // convert to kobo
        reference,
        callback_url: `${origin}/cart/${code}/payment-success?ref=${reference}`,
        metadata: {
          cartCode: code,
          sessionId,
          paymentType,
          amount,
        },
      }),
    });

    const data = await response.json();

    if (!data.status) {
      return NextResponse.json({ error: data.message || 'Paystack initialization failed' }, { status: 500 });
    }

    return NextResponse.json({
      authorization_url: data.data.authorization_url,
      reference: data.data.reference,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
