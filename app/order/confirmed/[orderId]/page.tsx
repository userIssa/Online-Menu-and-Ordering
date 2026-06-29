'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { getPusherClient, isPusherMock } from '@/lib/pusher-client';

interface IOrderSnapshotItem {
  menuItemId: string;
  name: string;
  price: number;
  quantity: number;
  memberName: string;
  memberSessionId: string;
}

interface IOrder {
  _id: string;
  cartId: string;
  eventId: string;
  paymentRef: string;
  paymentType: 'individual' | 'full';
  paidBy: string;
  itemsSnapshot: IOrderSnapshotItem[];
  totalAmount: number;
  status: 'pending' | 'confirmed' | 'preparing' | 'delivered';
  createdAt: string;
}

export default function OrderConfirmed() {
  const params = useParams();
  const orderId = params.orderId as string;

  const [order, setOrder] = useState<IOrder | null>(null);
  const [tableLocation, setTableLocation] = useState('Table');
  const [loading, setLoading] = useState(true);
  const [confetti, setConfetti] = useState<Array<{ id: number; left: string; color: string; delay: string; duration: string; rotate: string }>>([]);

  // Generate Confetti
  useEffect(() => {
    const colors = ['#ffe08f', '#930011', '#fed977'];
    const items = Array.from({ length: 40 }).map((_, i) => ({
      id: i,
      left: `${Math.random() * 100}vw`,
      color: colors[Math.floor(Math.random() * colors.length)],
      delay: `${Math.random() * 1}s`,
      duration: `${1.5 + Math.random() * 2}s`,
      rotate: `${Math.random() * 360}deg`
    }));
    setConfetti(items);
  }, []);

  const fetchOrder = async () => {
    try {
      const res = await fetch(`/api/orders/${orderId}`);
      const data = await res.json();
      if (res.ok) {
        setOrder(data.order);
        setTableLocation(data.tableLocation);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrder();
  }, [orderId]);

  // Real-time status sync via Pusher or Polling
  useEffect(() => {
    if (loading || !order) return;

    if (isPusherMock) {
      // Polling Fallback: 5 seconds
      const interval = setInterval(() => {
        fetchOrder();
      }, 5000);
      return () => clearInterval(interval);
    } else {
      const pusher = getPusherClient();
      if (pusher) {
        const channelName = `order-${orderId}`;
        const channel = pusher.subscribe(channelName);

        channel.bind('status-updated', (data: { status: any }) => {
          setOrder((prev) => (prev ? { ...prev, status: data.status } : null));
        });

        return () => {
          pusher.unsubscribe(channelName);
        };
      }
    }
  }, [loading, orderId]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen">
        <div className="inline-block w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
        <p className="mt-md text-on-surface-variant font-medium">Loading confirmation summary...</p>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen text-center p-container-margin">
        <span className="material-symbols-outlined text-[64px] text-primary mb-md">error</span>
        <h2 className="font-sans text-headline-sm font-bold">Order Not Found</h2>
        <p className="text-on-surface-variant mt-sm mb-lg">We couldn't retrieve the details for this order ID.</p>
        <Link href="/" className="bg-primary text-on-primary font-bold px-6 py-3 rounded-lg shadow-sm">
          Return to Events
        </Link>
      </div>
    );
  }

  // Get status label and progress percentage
  const getStatusLabel = () => {
    switch (order.status) {
      case 'pending':
      case 'confirmed':
        return 'Order Confirmed';
      case 'preparing':
        return 'Chef is preparing your meal';
      case 'delivered':
        return 'Order Delivered';
      default:
        return 'Order Confirmed';
    }
  };

  const getStatusProgress = () => {
    switch (order.status) {
      case 'pending':
      case 'confirmed':
        return 125.6 * (1 - 0.25); // 25% progress
      case 'preparing':
        return 125.6 * (1 - 0.65); // 65% progress
      case 'delivered':
        return 0; // 100% progress
      default:
        return 125.6 * (1 - 0.25);
    }
  };

  return (
    <div className="bg-background font-sans text-on-background min-h-screen flex flex-col items-center relative overflow-hidden">
      {/* Confetti Overlay */}
      {confetti.map((item) => (
        <div
          key={item.id}
          className="absolute z-0 w-2.5 h-2.5 rounded-sm opacity-80 pointer-events-none"
          style={{
            left: item.left,
            top: '-10px',
            backgroundColor: item.color,
            transform: `rotate(${item.rotate})`,
            animation: `fallDown ${item.duration} ease-in-out ${item.delay} forwards`
          }}
        />
      ))}

      <style jsx global>{`
        @keyframes fallDown {
          0% { transform: translateY(0) rotate(0deg); opacity: 1; }
          100% { transform: translateY(110vh) rotate(720deg); opacity: 0; }
        }
      `}</style>

      <main className="w-full max-w-md px-container-margin py-xl flex flex-col items-center relative z-10 flex-grow">
        {/* Success State Header */}
        <section className="flex flex-col items-center mb-xl text-center">
          <div className="success-checkmark-animation relative bg-secondary-fixed p-6 rounded-full shadow-[0_4px_16px_0_rgba(117,91,0,0.15)] mb-md">
            <span
              className="material-symbols-outlined text-[64px] text-on-secondary-fixed"
              style={{ fontVariationSettings: "'FILL' 1" }}
            >
              check_circle
            </span>
          </div>
          <h1 className="font-sans text-display-lg-mobile text-primary font-extrabold tracking-tighter">
            Order Confirmed!
          </h1>
          <p className="font-sans text-body-md text-on-surface-variant mt-xs">
            Your meal is being prepared with precision.
          </p>
        </section>

        {/* Order Summary Card */}
        <section className="w-full bg-surface-container-lowest rounded-xl shadow-[0_4px_16px_0_rgba(46,49,50,0.08)] p-md mb-lg border border-surface-variant/30">
          <div className="flex justify-between items-center border-b border-surface-container-high pb-md mb-md">
            <div className="flex flex-col">
              <span className="font-sans text-label-sm text-on-surface-variant uppercase tracking-widest font-bold">
                Total Paid
              </span>
              <span className="font-sans text-headline-md text-on-surface font-extrabold">
                ₦{order.totalAmount.toLocaleString()}
              </span>
            </div>
            <div className="flex flex-col items-end">
              <span className="font-sans text-label-sm text-on-surface-variant uppercase tracking-widest font-bold">
                Location
              </span>
              <span className="font-sans text-headline-md text-on-surface font-extrabold">
                {tableLocation}
              </span>
            </div>
          </div>
          
          <div className="flex flex-col gap-sm">
            <div className="flex justify-between items-center mb-2">
              <span className="font-sans text-label-md text-on-surface-variant italic font-semibold">
                {order.itemsSnapshot.reduce((acc, item) => acc + item.quantity, 0)} Items Ordered
              </span>
              <span
                className="material-symbols-outlined text-secondary"
                style={{ fontVariationSettings: "'FILL' 1" }}
              >
                receipt_long
              </span>
            </div>

            {/* Item List */}
            <ul className="space-y-sm mt-xs">
              {order.itemsSnapshot.map((item, index) => (
                <li key={index} className="flex justify-between items-start">
                  <div className="flex items-start gap-sm">
                    <span className="font-sans text-label-sm bg-primary-fixed text-primary px-1.5 py-0.5 rounded font-bold">
                      {item.quantity}x
                    </span>
                    <div>
                      <p className="font-sans text-label-md text-on-surface font-bold">
                        {item.name}
                      </p>
                      <p className="font-sans text-label-sm text-on-surface-variant italic">
                        By {item.memberName}
                      </p>
                    </div>
                  </div>
                  <span className="font-sans text-label-md text-on-surface-variant">
                    ₦{(item.price * item.quantity).toLocaleString()}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Preparation Progress Teaser */}
        <section className="w-full bg-surface-container-low rounded-xl p-md mb-xl flex items-center gap-md border border-surface-variant/40">
          <div className="relative w-12 h-12">
            <svg className="w-full h-full transform -rotate-90">
              <circle
                className="text-surface-container-highest"
                cx="24"
                cy="24"
                fill="transparent"
                r="20"
                stroke="currentColor"
                strokeWidth="4"
              ></circle>
              <circle
                className="text-primary transition-all duration-1000"
                cx="24"
                cy="24"
                fill="transparent"
                r="20"
                stroke="currentColor"
                strokeDasharray="125.6"
                strokeDashoffset={getStatusProgress()}
                strokeWidth="4"
              ></circle>
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
              <span
                className="material-symbols-outlined text-primary text-[20px]"
                style={{ fontVariationSettings: "'FILL' 1" }}
              >
                restaurant
              </span>
            </div>
          </div>
          <div>
            <p className="font-sans text-label-md text-on-surface font-extrabold">
              {getStatusLabel()}
            </p>
            <p className="font-sans text-label-sm text-on-surface-variant font-medium">
              {order.status === 'delivered' ? 'Order ready and served' : 'Estimated wait: 10-15 mins'}
            </p>
          </div>
        </section>

        {/* Fixed Bottom Action Area */}
        <div className="w-full mt-auto">
          <Link
            href="/"
            className="w-full bg-secondary hover:bg-secondary-fixed-dim text-on-secondary hover:text-on-secondary-fixed py-lg rounded-xl font-sans text-headline-sm font-bold shadow-md active:scale-95 transition-all duration-200 uppercase tracking-tight flex items-center justify-center gap-base"
          >
            <span>Done</span>
            <span className="material-symbols-outlined">arrow_forward</span>
          </Link>
          <p className="text-center font-sans text-label-sm text-on-surface-variant mt-md">
            Order Reference: {order.paymentRef}
          </p>
        </div>
      </main>
    </div>
  );
}
