'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { getPusherClient, isPusherMock } from '@/lib/pusher-client';

interface IOrderSnapshotItem {
  menuItemId: string;
  name: string;
  price: number;
  quantity: number;
  memberName: string;
  memberSessionId: string;
}

interface IEnrichedOrder {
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
  tableLocation: string;
  joinCode: string;
}

export default function KitchenDashboard() {
  const [isAuthorized, setIsAuthorized] = useState<boolean | null>(null);
  const [password, setPassword] = useState('');
  const [orders, setOrders] = useState<IEnrichedOrder[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);
  const [newOrderAlert, setNewOrderAlert] = useState(false);
  const prevOrderCountRef = useRef(0);

  // Play a notification beep using Web Audio API
  const playBeep = () => {
    try {
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, ctx.currentTime);
      gain.gain.setValueAtTime(0.4, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.6);
      // Second tone
      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      osc2.connect(gain2);
      gain2.connect(ctx.destination);
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(1100, ctx.currentTime + 0.15);
      gain2.gain.setValueAtTime(0.3, ctx.currentTime + 0.15);
      gain2.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.75);
      osc2.start(ctx.currentTime + 0.15);
      osc2.stop(ctx.currentTime + 0.75);
    } catch (e) {
      console.warn('Audio playback failed:', e);
    }
  };

  const showNewOrderAlert = () => {
    setNewOrderAlert(true);
    setTimeout(() => setNewOrderAlert(false), 4000);
  };

  // Check auth on mount
  useEffect(() => {
    async function checkAuth() {
      try {
        const res = await fetch('/api/kitchen/orders');
        if (res.ok) {
          setIsAuthorized(true);
          const data = await res.json();
          setOrders(data);
        } else if (res.status === 401) {
          setIsAuthorized(false);
        }
      } catch (e) {
        console.error('Failed to check kitchen authorization:', e);
        setIsAuthorized(false);
      } finally {
        setLoadingOrders(false);
      }
    }
    checkAuth();
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/kitchen/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password })
      });
      if (res.ok) {
        setIsAuthorized(true);
        // Load orders immediately
        setLoadingOrders(true);
        const ordersRes = await fetch('/api/kitchen/orders');
        const ordersData = await ordersRes.json();
        setOrders(ordersData);
      } else {
        alert('Invalid password');
      }
    } catch (err) {
      console.error(err);
      alert('Login error');
    } finally {
      setLoadingOrders(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await fetch('/api/kitchen/logout', { method: 'POST' });
      setIsAuthorized(false);
    } catch (e) {
      console.error('Failed to logout:', e);
      alert('Error signing out');
    }
  };

  const loadOrders = async () => {
    try {
      const res = await fetch('/api/kitchen/orders');
      if (res.ok) {
        const data = await res.json();
        setOrders(data);
      }
    } catch (e) {
      console.error('Failed to reload orders:', e);
    }
  };

  // Real-time listener for incoming orders
  useEffect(() => {
    if (!isAuthorized) return;

    if (isPusherMock) {
      const interval = setInterval(async () => {
        await loadOrders();
        // Detect new orders in polling mode by comparing count
        setOrders((current) => {
          if (current.length > prevOrderCountRef.current) {
            playBeep();
            showNewOrderAlert();
          }
          prevOrderCountRef.current = current.length;
          return current;
        });
      }, 3000);
      return () => clearInterval(interval);
    } else {
      const pusher = getPusherClient();
      if (pusher) {
        const channel = pusher.subscribe('kitchen');
        channel.bind('new-order', () => {
          loadOrders();
          playBeep();
          showNewOrderAlert();
        });
        channel.bind('order-status-updated', () => {
          loadOrders();
        });
        return () => {
          pusher.unsubscribe('kitchen');
        };
      }
    }
  }, [isAuthorized]);

  const updateOrderStatus = async (orderId: string, currentStatus: string) => {
    let nextStatus: 'preparing' | 'delivered';
    if (currentStatus === 'confirmed' || currentStatus === 'pending') {
      nextStatus = 'preparing';
    } else if (currentStatus === 'preparing') {
      nextStatus = 'delivered';
    } else {
      return; // Already delivered or invalid
    }

    setUpdatingOrderId(orderId);
    try {
      const res = await fetch(`/api/kitchen/orders/${orderId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus })
      });
      if (res.ok) {
        // Optimistic UI updates
        setOrders((prev) =>
          prev
            .map((order) => (order._id === orderId ? { ...order, status: nextStatus } : order))
            .filter((order) => order.status !== 'delivered')
        );
      } else {
        alert('Failed to update status');
      }
    } catch (err) {
      console.error(err);
      alert('Network error updating order');
    } finally {
      setUpdatingOrderId(null);
    }
  };

  if (isAuthorized === null) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-on-background text-surface">
        <div className="inline-block w-8 h-8 border-4 border-secondary border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  // --- PASSWORD PROTECTION SIGN IN VIEW ---
  if (!isAuthorized) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-on-background text-surface font-sans p-gutter">
        <div className="bg-inverse-surface w-full max-w-md rounded-xl p-xl shadow-lg border border-outline/20 space-y-lg text-center">
          <div className="space-y-sm">
            <span className="material-symbols-outlined text-[64px] text-secondary">
              kitchen
            </span>
            <h2 className="font-sans text-headline-md font-extrabold text-surface">
              Kitchen staff sign in
            </h2>
            <p className="font-sans text-body-md text-surface-variant/70">
              Enter kitchen access password to view active orders.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-md">
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-surface-container-highest/20 border-2 border-outline/30 rounded-lg p-md text-center font-sans text-body-md text-surface focus:outline-none focus:border-secondary transition-all"
              placeholder="Enter kitchen password"
              required
            />
            <button
              type="submit"
              className="w-full bg-secondary hover:bg-secondary-fixed-dim text-on-secondary font-bold py-3 rounded-lg shadow-sm transition-all active:scale-95 duration-100"
            >
              Sign In
            </button>
          </form>
        </div>
      </div>
    );
  }

  // Group snapshot items by memberName for presentation
  const getItemsByMember = (items: IOrderSnapshotItem[]) => {
    const groups: { [key: string]: IOrderSnapshotItem[] } = {};
    items.forEach((item) => {
      if (!groups[item.memberName]) {
        groups[item.memberName] = [];
      }
      groups[item.memberName].push(item);
    });
    return Object.entries(groups);
  };

  return (
    <div className="text-on-surface bg-on-background min-h-screen pb-24 font-sans dark">
      {/* TopAppBar */}
      <header className="fixed top-0 w-full z-50 flex justify-between items-center px-container-margin h-20 bg-primary shadow-sm text-on-primary">
        <div className="flex items-center gap-sm">
          <img src="/genesis-logo1.png" alt="Genesis Logo" className="h-9 w-auto object-contain" />
        </div>
        <div className="hidden md:flex gap-8 items-center">
          <nav className="flex gap-6">
            <span className="text-secondary-fixed font-bold border-b-2 border-secondary-fixed font-sans text-label-md cursor-default">
              Kitchen Queue
            </span>
          </nav>
        </div>
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 rounded-full bg-secondary-fixed flex items-center justify-center text-on-secondary-fixed font-bold">
            KS
          </div>
          <button
            onClick={handleSignOut}
            className="flex items-center gap-1 bg-transparent hover:bg-white/10 text-on-primary font-bold px-3 py-1.5 rounded-lg transition-all active:scale-95 font-sans text-label-sm border border-white/20"
          >
            <span className="material-symbols-outlined text-[18px]">logout</span>
            <span className="hidden sm:inline">Sign Out</span>
          </button>
        </div>
      </header>

      {/* Main Content Canvas */}
      <main className="pt-28 px-container-margin max-w-7xl mx-auto">
        <div className="flex justify-between items-end mb-8 flex-wrap gap-4">
          <div>
            <h2 className="font-sans text-display-lg-mobile md:text-[36px] font-extrabold text-on-primary-container tracking-tight text-white">
              KITCHEN QUEUE
            </h2>
            <p className="text-on-surface-variant dark:text-surface-variant font-sans text-body-md text-gray-400">
              Live view of all paid table orders.
            </p>
          </div>
          <div className="flex items-center gap-2 px-4 py-2 bg-inverse-surface rounded-full border border-outline/30">
            <div className="w-3 h-3 bg-secondary rounded-full animate-pulse"></div>
            <span className="font-sans text-label-md font-bold text-white">
              {orders.length} Active Orders
            </span>
          </div>
        </div>

        {loadingOrders ? (
          <div className="py-xl text-center">
            <div className="inline-block w-8 h-8 border-4 border-secondary border-t-transparent rounded-full animate-spin"></div>
            <p className="mt-md text-gray-400 font-medium">Loading orders queue...</p>
          </div>
        ) : orders.length === 0 ? (
          <div className="bg-inverse-surface rounded-xl p-xl shadow-lg border border-outline/10 text-center space-y-md">
            <span className="material-symbols-outlined text-[64px] text-secondary">
              restaurant
            </span>
            <h3 className="font-sans text-headline-sm font-bold text-white">All caught up!</h3>
            <p className="text-gray-400 max-w-md mx-auto">
              There are no pending orders in the kitchen queue. Any new paid cart orders will pop up here in real time.
            </p>
          </div>
        ) : (
          /* Kitchen Grid */
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-lg">
            {orders.map((order) => {
              const members = getItemsByMember(order.itemsSnapshot);
              return (
                <div
                  key={order._id}
                  className="bg-inverse-surface rounded-xl flex flex-col shadow-[0_4px_16px_0_rgba(0,0,0,0.3)] border border-outline/10 overflow-hidden"
                >
                  <div className="p-5 border-b border-outline/20 bg-surface-container-highest/5">
                    <div className="flex justify-between items-start mb-2">
                      <h3 className="font-sans text-headline-md font-bold text-white">
                        {order.tableLocation}
                      </h3>
                      <span
                        className={`px-3 py-1 bg-transparent border-2 rounded-full font-sans text-label-sm uppercase font-bold ${
                          order.status === 'preparing'
                            ? 'border-secondary text-secondary status-preparing'
                            : 'border-white text-white'
                        }`}
                      >
                        {order.status === 'confirmed' ? 'Confirmed' : 'Preparing'}
                      </span>
                    </div>
                    <div className="flex justify-between text-gray-400 font-sans text-label-md">
                      <span>
                        Code: <span className="text-secondary font-bold">{order.joinCode}</span>
                      </span>
                      <span className="flex items-center gap-1 font-bold text-white">
                        <span className="material-symbols-outlined text-[16px]">schedule</span>
                        {new Date(order.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  </div>

                  <div className="p-5 flex-grow space-y-6">
                    {members.map(([memberName, memberItems]) => (
                      <div key={memberName} className="space-y-2">
                        <p className="font-sans text-label-sm text-secondary/70 uppercase tracking-widest font-extrabold">
                          Member: {memberName}
                        </p>
                        <ul className="space-y-1 ml-2">
                          {memberItems.map((item, idx) => (
                            <li
                              key={idx}
                              className="flex justify-between items-center text-white font-sans text-body-md"
                            >
                              <span className="flex gap-2">
                                <span className="text-secondary font-bold">{item.quantity}x</span>
                                <span className="font-medium">{item.name}</span>
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>

                  <div className="p-4 bg-surface-container-highest/10 border-t border-outline/10">
                    <button
                      onClick={() => updateOrderStatus(order._id, order.status)}
                      disabled={updatingOrderId === order._id}
                      className="w-full bg-secondary hover:bg-secondary-fixed-dim text-on-secondary hover:text-on-secondary-fixed font-sans text-headline-sm font-bold py-4 rounded-lg transition-all flex items-center justify-center gap-3 active:scale-95 duration-200 disabled:opacity-50"
                    >
                      {updatingOrderId === order._id ? (
                        <div className="w-5 h-5 border-2 border-on-secondary border-t-transparent rounded-full animate-spin"></div>
                      ) : (
                        <>
                          <span className="material-symbols-outlined">check_circle</span>
                          <span>
                            {order.status === 'confirmed' || order.status === 'pending'
                              ? 'Start Preparing'
                              : 'Mark as Delivered'}
                          </span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* BottomNavBar (Mobile Only) */}
      <nav className="md:hidden fixed bottom-0 w-full z-50 flex justify-around items-center px-4 py-2 bg-inverse-surface shadow-lg rounded-t-xl border-t border-outline/15">
        <Link href="/" className="flex flex-col items-center justify-center text-gray-400 p-2 font-sans text-label-sm">
          <span className="material-symbols-outlined">restaurant_menu</span>
          Events
        </Link>
        <span className="flex flex-col items-center justify-center bg-secondary text-on-secondary rounded-full px-4 py-1 font-sans text-label-sm font-bold cursor-default">
          <span className="material-symbols-outlined">receipt_long</span>
          Queue
        </span>
        <Link href="/admin" className="flex flex-col items-center justify-center text-gray-400 p-2 font-sans text-label-sm">
          <span className="material-symbols-outlined">admin_panel_settings</span>
          Admin
        </Link>
      </nav>
    </div>
  );
}
