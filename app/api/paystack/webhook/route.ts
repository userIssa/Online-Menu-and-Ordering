import { NextResponse } from 'next/server';
import crypto from 'crypto';
import dbConnect from '@/lib/db';
import { Cart, CartItem, Order } from '@/models/schemas';
import { pusherServerTrigger } from '@/lib/pusher';

const PAYSTACK_SECRET_KEY = process.env.PAYSTACK_SECRET_KEY || 'mock';

export async function POST(request: Request) {
  try {
    const rawBody = await request.text();
    const signature = request.headers.get('x-paystack-signature');

    if (PAYSTACK_SECRET_KEY !== 'mock' && signature) {
      const hash = crypto
        .createHmac('sha512', PAYSTACK_SECRET_KEY)
        .update(rawBody)
        .digest('hex');

      if (hash !== signature) {
        return NextResponse.json({ error: 'Invalid signature' }, { status: 400 });
      }
    }

    const body = JSON.parse(rawBody);

    if (body.event === 'charge.success') {
      await dbConnect();
      const data = body.data;
      const reference = data.reference;
      const metadata = data.metadata || {};
      const { cartCode, paymentType, sessionId, amount } = metadata;

      if (!cartCode) {
        return NextResponse.json({ message: 'No cartCode in metadata, skipping' });
      }

      // Check if order already exists for this reference
      const existingOrder = await Order.findOne({ paymentRef: reference });
      if (existingOrder) {
        return NextResponse.json({ message: 'Order already processed' });
      }

      const cart = await Cart.findOne({ joinCode: cartCode.toUpperCase() });
      if (!cart) {
        return NextResponse.json({ error: 'Cart not found' }, { status: 404 });
      }

      const cartItems = await CartItem.find({ cartId: cart._id }).populate('menuItemId');
      if (cartItems.length === 0) {
        return NextResponse.json({ message: 'Cart items already cleared' });
      }

      let order;

      if (paymentType === 'full') {
        const payerMember = cart.members.find((m) => m.sessionId === sessionId);
        const payerName = payerMember ? payerMember.name : 'Unknown';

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

        await pusherServerTrigger(`cart-${cart.joinCode}`, 'cart-paid', {
          orderId: order._id,
          paidBy: payerName
        });

        await pusherServerTrigger('kitchen', 'new-order', {
          orderId: order._id,
          tableLocation: cart.tableLocation,
          joinCode: cart.joinCode
        });

      } else {
        const payerMember = cart.members.find((m) => m.sessionId === sessionId);
        const payerName = payerMember ? payerMember.name : 'Unknown';

        const memberItems = cartItems.filter((item) => item.memberSessionId === sessionId);
        if (memberItems.length > 0) {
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
            await pusherServerTrigger(`cart-${cart.joinCode}`, 'cart-paid', {
              orderId: order._id,
              paidBy: 'All members paid individually'
            });
          } else {
            await pusherServerTrigger(`cart-${cart.joinCode}`, 'cart-updated', {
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
      }
    }

    return NextResponse.json({ status: 'success' });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
