'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { getPusherClient, isPusherMock } from '@/lib/pusher-client';

interface ICartMember {
  name: string;
  sessionId: string;
}

interface ICart {
  _id: string;
  joinCode: string;
  tableLocation: string;
  eventId: string | {
    _id: string;
    name: string;
    requirePayment: boolean;
    showImages: boolean;
  };
  members: ICartMember[];
  status: 'open' | 'pending' | 'paid' | 'expired' | 'delivered';
  expiresAt: string;
  createdBy: string;
}

interface ICartItem {
  _id: string;
  memberSessionId: string;
  memberName: string;
  menuItemId: {
    _id: string;
    name: string;
    price: number;
    category: string;
    imageUrl: string;
  };
  quantity: number;
}

export default function GroupCart() {
  const params = useParams();
  const router = useRouter();
  const cartCode = (params.cartCode as string).toUpperCase();

  const [cart, setCart] = useState<ICart | null>(null);
  const [items, setItems] = useState<ICartItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [localCart, setLocalCart] = useState<{ sessionId: string; name: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [delivered, setDelivered] = useState(false);

  // Checkout modal states
  const [checkoutModalOpen, setCheckoutModalOpen] = useState(false);
  const [checkoutType, setCheckoutType] = useState<'individual' | 'full'>('full');
  const [email, setEmail] = useState('');
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [timeLeft, setTimeLeft] = useState('');
  const [timeIsLow, setTimeIsLow] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);

  const requirePayment = cart?.eventId && typeof cart.eventId === 'object'
    ? (cart.eventId as any).requirePayment !== false
    : true;

  const pusherChannelRef = useRef<any>(null);

  // Countdown timer for cart expiry
  useEffect(() => {
    if (!cart?.expiresAt) return;
    const tick = () => {
      const diff = new Date(cart.expiresAt).getTime() - Date.now();
      if (diff <= 0) {
        setTimeLeft('Expired');
        return;
      }
      const mins = Math.floor(diff / 60000);
      const secs = Math.floor((diff % 60000) / 1000);
      setTimeLeft(`${mins}m ${secs.toString().padStart(2, '0')}s`);
      setTimeIsLow(diff < 5 * 60 * 1000); // < 5 min
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [cart?.expiresAt]);

  // Copy shareable join link
  const shareLinkToClipboard = () => {
    if (!cart) return;
    const localCartData = localStorage.getItem('genesis_active_cart');
    let evId = typeof cart.eventId === 'object' ? cart.eventId._id : cart.eventId;
    if (localCartData) {
      try { evId = JSON.parse(localCartData).eventId || evId; } catch {}
    }
    const url = `${window.location.origin}/event/${evId}/cart/join?code=${cartCode}`;
    navigator.clipboard.writeText(url);
    setLinkCopied(true);
    setTimeout(() => setLinkCopied(false), 2500);
  };

  // Leave cart (clear local session and go back to event)
  const leaveCart = () => {
    if (!confirm('Are you sure you want to leave this cart? Your items will remain for other members.')) return;
    localStorage.removeItem('genesis_active_cart');
    const evId = cart?.eventId && (typeof cart.eventId === 'object' ? cart.eventId._id : cart.eventId);
    router.push(evId ? `/event/${evId}` : '/');
  };

  // Load session from localStorage
  useEffect(() => {
    const savedCart = localStorage.getItem('genesis_active_cart');
    if (savedCart) {
      try {
        const parsed = JSON.parse(savedCart);
        if (parsed.joinCode.toUpperCase() === cartCode) {
          setLocalCart({ sessionId: parsed.sessionId, name: parsed.name });
          setEmail(localStorage.getItem('genesis_billing_email') || '');
        }
      } catch (e) {
        console.error('Failed to parse saved cart:', e);
      }
    }
  }, [cartCode]);

  // Fetch initial cart data
  const fetchCartData = async () => {
    try {
      const res = await fetch(`/api/cart/${cartCode}`);
      const data = await res.json();
      if (res.ok) {
        if (data.error === 'Cart has expired') {
          router.push('/');
          alert('This cart has expired due to 1 hour of inactivity.');
          return;
        }
        // Check if the order has been delivered
        if (data.cart?.status === 'delivered') {
          setCart(data.cart);
          setItems(data.items);
          setDelivered(true);
          return;
        }
        setCart(data.cart);
        setItems(data.items);
      } else {
        alert(data.error || 'Cart not found');
        router.push('/');
      }
    } catch (e) {
      console.error('Error fetching cart:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCartData();
  }, [cartCode]);

  // Set up Pusher real-time updates or polling fallback
  useEffect(() => {
    if (loading || !cart) return;

    if (isPusherMock) {
      // Polling Fallback: 3 seconds
      console.log('Pusher is mock. Starting polling fallback...');
      const interval = setInterval(async () => {
        // Stop polling once delivered
        if (delivered) return;
        await fetchCartData();
      }, 3000);
      return () => clearInterval(interval);
    } else {
      // Pusher Client Binding
      const pusher = getPusherClient();
      if (pusher) {
        const channelName = `cart-${cartCode}`;
        const channel = pusher.subscribe(channelName);
        pusherChannelRef.current = channel;

        channel.bind('member-joined', (data: { members: ICartMember[] }) => {
          setCart((prev) => (prev ? { ...prev, members: data.members } : null));
        });

        channel.bind('cart-updated', (data: { items: ICartItem[]; cartStatus: any }) => {
          setItems(data.items);
          setCart((prev) => (prev ? { ...prev, status: data.cartStatus } : null));
        });

        channel.bind('cart-paid', (data: { orderId: string; paidBy: string }) => {
          alert(`Cart completed! Paid by: ${data.paidBy}`);
          router.push(`/order/confirmed/${data.orderId}`);
        });

        channel.bind('cart-delivered', () => {
          setDelivered(true);
        });

        return () => {
          pusher.unsubscribe(channelName);
        };
      }
    }
  }, [loading, cartCode]);

  const copyCode = () => {
    navigator.clipboard.writeText(cartCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Modify item quantity helper
  const handleModifyQuantity = async (menuItemId: string, change: number, action: 'add' | 'remove') => {
    if (!localCart) return;

    try {
      const res = await fetch(`/api/cart/${cartCode}/items`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          menuItemId,
          quantity: Math.abs(change),
          sessionId: localCart.sessionId,
          memberName: localCart.name,
          action,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        setItems(data.items);
      } else {
        alert(data.error || 'Failed to modify cart');
      }
    } catch (e) {
      console.error(e);
      alert('Network error modifying cart');
    }
  };

  const openCheckout = (type: 'individual' | 'full') => {
    if (!localCart) {
      alert('You are not a member of this cart. Please join first.');
      return;
    }
    setCheckoutType(type);
    setCheckoutModalOpen(true);
  };

  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;

    // Save email for next time
    localStorage.setItem('genesis_billing_email', email);
    setCheckoutLoading(true);

    try {
      const checkoutAmount = checkoutType === 'full' ? fullTotal : personalTotal;

      const res = await fetch(`/api/cart/${cartCode}/checkout`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          paymentType: checkoutType,
          sessionId: localCart?.sessionId,
          email,
          amount: checkoutAmount,
        }),
      });

      const data = await res.json();
      if (res.ok && data.authorization_url) {
        // Redirect to Paystack or Mock Payment screen
        window.location.href = data.authorization_url;
      } else {
        alert(data.error || 'Checkout initiation failed');
        setCheckoutLoading(false);
      }
    } catch (err) {
      console.error(err);
      alert('Error during checkout initiation');
      setCheckoutLoading(false);
    }
  };

  // Calculations
  const subtotal = items.reduce((acc, item) => acc + item.menuItemId.price * item.quantity, 0);
  const serviceFee = subtotal * 0.1;
  const fullTotal = subtotal + serviceFee;

  const personalSubtotal = items
    .filter((item) => item.memberSessionId === localCart?.sessionId)
    .reduce((acc, item) => acc + item.menuItemId.price * item.quantity, 0);
  const personalServiceFee = personalSubtotal * 0.1;
  const personalTotal = personalSubtotal + personalServiceFee;

  // Group items by member session ID
  const membersWithItems = cart?.members.map((m) => {
    const memberItems = items.filter((item) => item.memberSessionId === m.sessionId);
    return {
      ...m,
      items: memberItems,
    };
  }) || [];

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen">
        <div className="inline-block w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
        <p className="mt-md text-on-surface-variant font-medium">Loading group cart...</p>
      </div>
    );
  }

  // ── Delivered Screen ─────────────────────────────────────────────────────
  if (delivered) {
    const eventId = cart?.eventId && (typeof cart.eventId === 'object' ? cart.eventId._id : cart.eventId);

    const handleStartNew = () => {
      localStorage.removeItem('genesis_active_cart');
      router.push(eventId ? `/event/${eventId}` : '/');
    };

    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-background px-gutter text-center">
        <div className="bg-surface-container-lowest rounded-2xl p-xl shadow-[0_16px_40px_rgba(46,49,50,0.12)] border border-surface-variant/30 w-full max-w-md space-y-lg success-checkmark-animation">
          {/* Icon */}
          <div className="mx-auto w-20 h-20 rounded-full bg-secondary-fixed flex items-center justify-center">
            <span className="material-symbols-outlined text-[44px] text-on-secondary-fixed">dining</span>
          </div>

          {/* Copy */}
          <div className="space-y-sm">
            <h2 className="font-sans text-headline-md font-extrabold text-on-surface">
              Enjoy your meal! 🍽️
            </h2>
            <p className="font-sans text-body-md text-on-surface-variant">
              Your order for <span className="font-bold text-on-surface">{cart?.tableLocation}</span> has been delivered.
              We hope you love it!
            </p>
          </div>

          {/* Divider */}
          <div className="border-t border-surface-variant/30" />

          {/* Order summary chips */}
          {items.length > 0 && (
            <div className="text-left space-y-xs">
              <p className="font-sans text-label-sm text-on-surface-variant uppercase tracking-widest font-bold">What you ordered</p>
              <ul className="space-y-xs">
                {items.map((item) => (
                  <li key={item._id} className="flex justify-between items-center font-sans text-body-md">
                    <span className="text-on-surface">{item.quantity}× {item.menuItemId.name}</span>
                <span className="font-bold text-primary">₦{(item.menuItemId.price * item.quantity).toLocaleString()}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* CTA */}
          <button
            onClick={handleStartNew}
            className="w-full bg-secondary hover:bg-secondary-fixed-dim text-on-secondary hover:text-on-secondary-fixed font-sans text-label-md font-extrabold py-4 rounded-xl premium-shadow active:scale-95 transition-all flex items-center justify-center gap-sm"
          >
            <span className="material-symbols-outlined text-[20px]">add_shopping_cart</span>
            <span>Start a New Order</span>
          </button>

          <button
            onClick={() => router.push('/')}
            className="w-full text-primary font-sans text-label-sm font-bold py-2 rounded-lg hover:bg-primary-fixed/20 transition-colors"
          >
            Back to Events
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen text-on-background bg-background pb-40">
      {/* Top AppBar */}
      <header className="fixed top-0 w-full z-50 flex justify-between items-center px-container-margin h-20 bg-primary shadow-sm text-on-primary">
        <div className="flex items-center gap-3">
          <Link href={cart ? `/event/${typeof cart.eventId === 'object' ? cart.eventId._id : cart.eventId}` : '/'} className="active:scale-95 duration-100 flex items-center">
            <span className="material-symbols-outlined text-[28px] mr-2">arrow_back</span>
          </Link>
          <img src="/genesis-logo1.png" alt="Genesis Logo" className="h-9 w-auto object-contain" />
        </div>
        <div className="flex items-center gap-4">
          <a
            href="https://genesisrestaurant.com.ng/restaurants"
            target="_blank"
            rel="noopener noreferrer"
            className="border border-on-primary/30 hover:bg-on-primary/10 text-on-primary font-sans text-label-sm font-bold px-3 py-1.5 rounded-lg active:scale-95 duration-100 flex items-center gap-1.5"
          >
            <span className="material-symbols-outlined text-[15px]">location_on</span>
            <span className="hidden sm:inline">See Our Locations</span>
            <span className="sm:hidden">Locations</span>
          </a>
          <span className="material-symbols-outlined text-[28px]">shopping_bag</span>
        </div>
      </header>

      {/* Main Content */}
      <main className="mt-24 px-container-margin max-w-2xl mx-auto w-full flex-grow">
        {/* Group Status Section */}
        <section className="mb-xl flex flex-col gap-sm">
          {/* Expiry Countdown */}
          {timeLeft && (
            <div className={`flex items-center gap-2 text-label-sm font-bold px-md py-sm rounded-lg w-fit ${
              timeIsLow
                ? 'bg-error/10 text-error'
                : 'bg-surface-container-low text-on-surface-variant'
            }`}>
              <span className="material-symbols-outlined text-[16px]">timer</span>
              <span>Cart expires in {timeLeft}</span>
            </div>
          )}

          <div className="flex items-center justify-between flex-wrap gap-4">
            <div>
              <h2 className="font-sans text-headline-md text-on-surface font-extrabold">
                {cart?.tableLocation || 'Catering Cart'}
              </h2>
              <p className="font-sans text-body-md text-on-surface-variant">
                Collaborative Group Order Queue
              </p>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              {/* Copy join code */}
              <button
                onClick={copyCode}
                className="bg-secondary-fixed text-on-secondary-fixed px-4 py-2 rounded-full flex items-center gap-2 premium-shadow transition-all active:scale-95"
              >
                <span className="font-sans text-label-md font-bold">
                  {copied ? 'Copied!' : `Code: ${cartCode}`}
                </span>
                <span className="material-symbols-outlined text-[18px]">
                  {copied ? 'check' : 'content_copy'}
                </span>
              </button>
              {/* Copy join link */}
              <button
                onClick={shareLinkToClipboard}
                className="bg-surface-container-low text-on-surface-variant px-3 py-2 rounded-full flex items-center gap-1 border border-surface-variant/50 transition-all active:scale-95 hover:bg-surface-container"
              >
                <span className="material-symbols-outlined text-[18px]">{linkCopied ? 'check' : 'share'}</span>
                <span className="font-sans text-label-sm font-bold">{linkCopied ? 'Copied!' : 'Share Link'}</span>
              </button>
            </div>
          </div>

          {/* Continue Shopping + Leave Cart */}
          <div className="flex items-center gap-md flex-wrap">
            {cart?.eventId && (
              <Link
                href={`/event/${typeof cart.eventId === 'object' ? cart.eventId._id : cart.eventId}`}
                className="flex items-center gap-1 text-secondary font-bold font-sans text-label-sm hover:underline"
              >
                <span className="material-symbols-outlined text-[18px]">add_shopping_cart</span>
                Continue Shopping
              </Link>
            )}
            {localCart && cart?.createdBy !== localCart.sessionId && (
              <button
                onClick={leaveCart}
                className="flex items-center gap-1 text-on-surface-variant font-bold font-sans text-label-sm hover:text-error transition-colors"
              >
                <span className="material-symbols-outlined text-[18px]">logout</span>
                Leave Cart
              </button>
            )}
          </div>
        </section>

        {/* Bento Group Layout */}
        <div className="grid grid-cols-1 gap-lg">
          {membersWithItems.map((m) => {
            const isMe = m.sessionId === localCart?.sessionId;
            return (
              <div
                key={m.sessionId}
                className={`bg-surface-container-lowest p-md rounded-xl premium-shadow border ${
                  isMe ? 'border-2 border-secondary' : 'border-surface-variant'
                }`}
              >
                <div className="flex items-center justify-between mb-md">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full overflow-hidden bg-primary-fixed/20 flex items-center justify-center font-bold text-primary">
                      {m.name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <h3 className="font-sans text-headline-sm text-on-surface font-bold">
                        {m.name}'s Items
                      </h3>
                      {isMe && (
                        <span className="text-[10px] uppercase font-bold tracking-widest text-primary block">
                          Your Selections
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {m.items.length === 0 ? (
                  <p className="text-on-surface-variant italic font-sans text-body-md py-sm">
                    No items selected yet.
                  </p>
                ) : (
                  <div className="space-y-md">
                    {m.items.map((item) => (
                      <div
                        key={item._id}
                        className="flex justify-between items-center py-sm border-b border-surface-container last:border-0"
                      >
                        <div className="flex gap-4 items-center">
                          {isMe ? (
                            <div className="flex items-center gap-1.5 bg-surface-container-low p-1 rounded-lg">
                              <button
                                onClick={() => handleModifyQuantity(item.menuItemId._id, 1, 'remove')}
                                className="w-6 h-6 flex items-center justify-center bg-surface-container-lowest rounded text-primary hover:bg-primary-fixed/20 transition-all font-bold"
                              >
                                -
                              </button>
                              <span className="font-sans text-label-md text-on-surface font-bold min-w-4 text-center">
                                {item.quantity}
                              </span>
                              <button
                                onClick={() => handleModifyQuantity(item.menuItemId._id, 1, 'add')}
                                className="w-6 h-6 flex items-center justify-center bg-surface-container-lowest rounded text-primary hover:bg-primary-fixed/20 transition-all font-bold"
                              >
                                +
                              </button>
                            </div>
                          ) : (
                            <span className="font-sans text-label-md text-primary bg-primary-fixed px-2 py-1 rounded font-bold">
                              {item.quantity}x
                            </span>
                          )}
                          <div>
                            <p className="font-sans text-label-md text-on-surface font-bold">
                              {item.menuItemId.name}
                            </p>
                          </div>
                        </div>
                        <span className="font-sans text-label-md text-on-surface font-bold">
                          ₦{(item.menuItemId.price * item.quantity).toLocaleString()}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Order Summary Details */}
        {items.length > 0 && (
          <section className="mt-xl p-md bg-surface-container-low rounded-xl border border-surface-variant/40">
            <div className="flex justify-between items-center mb-sm">
              <span className="font-sans text-body-md text-on-surface-variant">Subtotal</span>
              <span className="font-sans text-label-md text-on-surface font-bold">
                ₦{subtotal.toLocaleString()}
              </span>
            </div>
            <div className="flex justify-between items-center mb-sm">
              <span className="font-sans text-body-md text-on-surface-variant">Service Fee (10%)</span>
              <span className="font-sans text-label-md text-on-surface font-bold">
                ₦{serviceFee.toLocaleString()}
              </span>
            </div>
            <div className="flex justify-between items-center pt-sm border-t border-outline-variant/30">
              <span className="font-sans text-headline-sm text-on-surface font-bold">Cart Total</span>
              <span className="font-sans text-headline-sm text-primary font-bold">
                ₦{fullTotal.toLocaleString()}
              </span>
            </div>
          </section>
        )}
      </main>

      {/* Bottom Sticky Payment Section */}
      {items.length > 0 && (
        <section className="fixed bottom-0 w-full z-40 bg-surface rounded-t-xl shadow-[0_-4px_16px_0_rgba(46,49,50,0.12)] p-container-margin border-t border-surface-variant/30">
          <div className="max-w-2xl mx-auto flex flex-col gap-md">
            {/* Price Summary */}
            <div className="flex justify-between items-end">
              <div className="flex flex-col">
                <span className="text-label-sm text-on-surface-variant uppercase tracking-widest font-bold">
                  My Personal Total
                </span>
                <span className="font-sans text-headline-md text-on-surface font-extrabold">
                  ₦{personalTotal.toLocaleString()}
                </span>
              </div>
              <div className="flex flex-col items-end">
                <span className="text-label-sm text-on-surface-variant uppercase tracking-widest text-right font-bold">
                  Full Table Total
                </span>
                <span className="font-sans text-headline-sm text-on-surface-variant font-bold">
                  ₦{fullTotal.toLocaleString()}
                </span>
              </div>
            </div>
            {/* CTA Buttons */}
            <div className="grid grid-cols-2 gap-md">
              {/* Secondary CTA: Pay My Items */}
              <button
                onClick={() => openCheckout('individual')}
                disabled={personalSubtotal === 0}
                className="h-14 border-2 border-primary text-primary font-sans text-label-md font-bold rounded-xl flex items-center justify-center transition-all hover:bg-primary-fixed/20 active:scale-95 disabled:opacity-50"
              >
                {requirePayment ? 'Pay My Items' : 'Submit My Items'}
              </button>
              {/* Primary CTA: Pay Full Cart */}
              <button
                onClick={() => openCheckout('full')}
                className="h-14 bg-secondary text-on-secondary font-sans text-label-md font-extrabold rounded-xl flex items-center justify-center premium-shadow transition-all hover:bg-secondary-fixed-dim hover:text-on-secondary-fixed active:scale-95"
              >
                {requirePayment ? 'Pay Full Cart' : 'Confirm Full Order'}
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Checkout Email Modal Dialog */}
      {checkoutModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-gutter scrim-blur">
          <div className="bg-surface-container-lowest w-full max-w-md rounded-xl shadow-[0_16px_32px_rgba(46,49,50,0.12)] p-xl flex flex-col gap-xl border border-surface-variant/30 success-checkmark-animation">
            <div className="text-center">
              <span className="material-symbols-outlined text-[48px] text-primary mb-sm">
                {requirePayment ? 'payments' : 'restaurant'}
              </span>
              <h3 className="font-sans text-headline-sm font-bold text-on-surface">
                {requirePayment
                  ? (checkoutType === 'full' ? 'Pay Full Table Total' : 'Pay My Personal Total')
                  : (checkoutType === 'full' ? 'Confirm Full Table Order' : 'Confirm My Personal Order')
                }
              </h3>
              <p className="font-sans text-body-md text-on-surface-variant mt-sm">
                {requirePayment
                  ? 'Enter your billing email to proceed to checkout via Paystack.'
                  : 'Enter your email to confirm and submit your order.'
                }
              </p>
            </div>

            <form onSubmit={handleCheckoutSubmit} className="space-y-md">
              <div className="space-y-xs">
                <label className="font-sans text-label-sm text-on-surface-variant font-bold ml-1">
                  Email Address
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-surface-container-low border-none rounded-lg p-md font-sans text-body-md text-on-surface focus:ring-1 focus:ring-secondary transition-all outline-none"
                  placeholder="e.g. customer@example.com"
                  required
                  disabled={checkoutLoading}
                />
              </div>

              <div className="pt-sm space-y-sm">
                <button
                  type="submit"
                  disabled={checkoutLoading}
                  className="w-full bg-secondary hover:bg-secondary-fixed-dim text-on-secondary hover:text-on-secondary-fixed font-sans text-label-md font-bold py-3.5 rounded-lg active:scale-95 transition-all flex items-center justify-center gap-sm disabled:opacity-50"
                >
                  {checkoutLoading ? (
                    <div className="w-5 h-5 border-2 border-on-secondary border-t-transparent rounded-full animate-spin"></div>
                  ) : (
                    <>
                      <span>{requirePayment ? 'Proceed to Payment' : 'Confirm Order'}</span>
                      <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setCheckoutModalOpen(false)}
                  disabled={checkoutLoading}
                  className="w-full bg-transparent border-2 border-primary/10 text-primary hover:bg-primary-fixed/20 font-sans text-label-md font-bold py-2.5 rounded-lg transition-colors"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
