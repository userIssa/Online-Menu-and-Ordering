'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

interface IEvent {
  _id: string;
  name: string;
  date: string;
  isActive: boolean;
  requirePayment: boolean;
  showImages: boolean;
  showDescriptions: boolean;
  backgroundUrl?: string;
  useFrostedGlass?: boolean;
}

interface IMenuItem {
  _id: string;
  name: string;
  description: string;
  price: number;
  category: string;
  imageUrl: string;
  isAvailable: boolean;
}

interface IOrder {
  _id: string;
  cartId: string;
  eventId: string;
  paymentRef: string;
  paymentType: 'individual' | 'full';
  paidBy: string;
  itemsSnapshot: Array<{
    name: string;
    price: number;
    quantity: number;
    memberName: string;
  }>;
  totalAmount: number;
  status: string;
  createdAt: string;
  tableLocation: string;
  joinCode: string;
  eventName: string;
}

export default function AdminDashboard() {
  const router = useRouter();
  const [authorized, setAuthorized] = useState<boolean | null>(null);
  const [activeTab, setActiveTab] = useState<'analytics' | 'events' | 'menu' | 'orders'>('analytics');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [analyticsEventId, setAnalyticsEventId] = useState<string>('all');

  // Database lists
  const [events, setEvents] = useState<IEvent[]>([]);
  const [selectedEventId, setSelectedEventId] = useState<string>('');
  const [menuItems, setMenuItems] = useState<IMenuItem[]>([]);
  const [orders, setOrders] = useState<IOrder[]>([]);

  // Loading states
  const [loading, setLoading] = useState(true);

  // Form states
  const [showEventModal, setShowEventModal] = useState(false);
  const [eventName, setEventName] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [eventRequirePayment, setEventRequirePayment] = useState(true);
  const [eventShowImages, setEventShowImages] = useState(true);
  const [eventBackgroundUrl, setEventBackgroundUrl] = useState('');
  const [eventUseFrostedGlass, setEventUseFrostedGlass] = useState(false);
  const [eventShowDescriptions, setEventShowDescriptions] = useState(true);
  
  const [showMenuModal, setShowMenuModal] = useState(false);
  const [editingMenuItem, setEditingMenuItem] = useState<IMenuItem | null>(null);
  const [itemName, setItemName] = useState('');
  const [itemDescription, setItemDescription] = useState('');
  const [itemPrice, setItemPrice] = useState('');
  const [itemCategory, setItemCategory] = useState('Starters');
  const [itemImageUrl, setItemImageUrl] = useState('');
  const [itemAvailable, setItemAvailable] = useState(true);

  useEffect(() => {
    async function checkAuth() {
      try {
        const res = await fetch('/api/events?admin=true');
        if (res.ok) {
          setAuthorized(true);
          const data = await res.json();
          setEvents(data);
          if (data.length > 0) {
            setSelectedEventId(data[0]._id);
          }
        } else {
          router.push('/admin/login');
        }
      } catch (e) {
        console.error(e);
        router.push('/admin/login');
      } finally {
        setLoading(false);
      }
    }
    checkAuth();
  }, [router]);

  // Load Menu Items when selected event changes
  useEffect(() => {
    if (!selectedEventId || !authorized) return;

    async function loadMenu() {
      try {
        const res = await fetch(`/api/events/${selectedEventId}/menu?admin=true`);
        if (res.ok) {
          const data = await res.json();
          setMenuItems(data);
        }
      } catch (err) {
        console.error(err);
      }
    }
    loadMenu();
  }, [selectedEventId, authorized]);

  // Load Orders
  const loadOrders = async () => {
    try {
      const res = await fetch('/api/admin/orders');
      if (res.ok) {
        const data = await res.json();
        setOrders(data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    if ((activeTab === 'orders' || activeTab === 'analytics') && authorized) {
      loadOrders();
    }
  }, [activeTab, authorized]);

  // Handle Event Creation
  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: eventName,
          date: eventDate,
          isActive: true,
          requirePayment: eventRequirePayment,
          showImages: eventShowImages,
          showDescriptions: eventShowDescriptions,
          backgroundUrl: eventBackgroundUrl,
          useFrostedGlass: eventUseFrostedGlass
        })
      });
      if (res.ok) {
        const newEvent = await res.json();
        setEvents((prev) => [newEvent, ...prev]);
        setShowEventModal(false);
        setEventName('');
        setEventDate('');
        setEventRequirePayment(true);
        setEventShowImages(true);
        setEventShowDescriptions(true);
        setEventBackgroundUrl('');
        setEventUseFrostedGlass(false);
        if (!selectedEventId) {
          setSelectedEventId(newEvent._id);
        }
      } else {
        alert('Failed to create event');
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Toggle Event Active State
  const toggleEventActive = async (event: IEvent) => {
    try {
      const updateRes = await fetch(`/api/events/${event._id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: !event.isActive })
      });
      if (updateRes.ok) {
        setEvents((prev) =>
          prev.map((e) => (e._id === event._id ? { ...e, isActive: !e.isActive } : e))
        );
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Toggle Event Settings Feature
  const toggleEventFeature = async (event: IEvent, feature: 'requirePayment' | 'showImages' | 'useFrostedGlass' | 'showDescriptions') => {
    try {
      const currentValue = event[feature] !== false && event[feature] !== undefined;
      const newValue = !currentValue;
      const updateRes = await fetch(`/api/events/${event._id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ [feature]: newValue })
      });
      if (updateRes.ok) {
        setEvents((prev) =>
          prev.map((e) => (e._id === event._id ? { ...e, [feature]: newValue } : e))
        );
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Handle Update Event Background URL
  const handleUpdateEventBackground = async (event: IEvent, newUrl: string) => {
    try {
      const updateRes = await fetch(`/api/events/${event._id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ backgroundUrl: newUrl })
      });
      if (updateRes.ok) {
        setEvents((prev) =>
          prev.map((e) => (e._id === event._id ? { ...e, backgroundUrl: newUrl } : e))
        );
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Handle Menu Item Creation/Editing
  const handleSaveMenuItem = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      name: itemName,
      description: itemDescription,
      price: Number(itemPrice),
      category: itemCategory,
      imageUrl: itemImageUrl || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?q=80&w=1780&auto=format&fit=crop',
      isAvailable: itemAvailable
    };

    try {
      if (editingMenuItem) {
        const res = await fetch(`/api/menu-items/${editingMenuItem._id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        if (res.ok) {
          const updatedItem = await res.json();
          setMenuItems((prev) =>
            prev.map((item) => (item._id === editingMenuItem._id ? updatedItem : item))
          );
          setShowMenuModal(false);
          resetMenuForm();
        }
      } else {
        const res = await fetch(`/api/events/${selectedEventId}/menu`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        if (res.ok) {
          const newItem = await res.json();
          setMenuItems((prev) => [...prev, newItem]);
          setShowMenuModal(false);
          resetMenuForm();
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  const startEditMenuItem = (item: IMenuItem) => {
    setEditingMenuItem(item);
    setItemName(item.name);
    setItemDescription(item.description);
    setItemPrice(item.price.toString());
    setItemCategory(item.category);
    setItemImageUrl(item.imageUrl);
    setItemAvailable(item.isAvailable);
    setShowMenuModal(true);
  };

  const resetMenuForm = () => {
    setEditingMenuItem(null);
    setItemName('');
    setItemDescription('');
    setItemPrice('');
    setItemCategory('Starters');
    setItemImageUrl('');
    setItemAvailable(true);
  };

  // Toggle Menu Item Availability
  const toggleItemAvailability = async (item: IMenuItem) => {
    try {
      const res = await fetch(`/api/menu-items/${item._id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isAvailable: !item.isAvailable })
      });
      if (res.ok) {
        setMenuItems((prev) =>
          prev.map((m) => (m._id === item._id ? { ...m, isAvailable: !m.isAvailable } : m))
        );
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Delete Menu Item
  const handleDeleteMenuItem = async (id: string) => {
    if (!confirm('Are you sure you want to delete this menu item?')) return;
    try {
      const res = await fetch(`/api/menu-items/${id}`, {
        method: 'DELETE'
      });
      if (res.ok) {
        setMenuItems((prev) => prev.filter((item) => item._id !== id));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleSignOut = async () => {
    try {
      await fetch('/api/admin/logout', { method: 'POST' });
    } catch (e) {
      console.error('Failed to log out on server:', e);
    }
    router.push('/admin/login');
  };

  // Helper: navigate tab and close drawer on mobile
  const navigateTo = (tab: 'analytics' | 'events' | 'menu' | 'orders') => {
    setActiveTab(tab);
    setDrawerOpen(false);
  };

  const tabLabel = {
    analytics: 'Catering Insights & Analytics',
    events: 'Events Coordinator',
    menu: 'Menu Catalog Manager',
    orders: 'Order Summary Dashboard',
  };

  if (authorized === null) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen">
        <div className="inline-block w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  // ── Shared Nav Items ──────────────────────────────────────────────────────
  const navItems: { tab: 'analytics' | 'events' | 'menu' | 'orders'; icon: string; label: string }[] = [
    { tab: 'analytics', icon: 'bar_chart', label: 'Analytics' },
    { tab: 'events', icon: 'event', label: 'Manage Events' },
    { tab: 'menu', icon: 'edit_note', label: 'Menu Catalog' },
    { tab: 'orders', icon: 'payments', label: 'Order History' },
  ];

  // Analytics event filter and calculations
  const filteredOrdersForAnalytics = analyticsEventId === 'all'
    ? orders
    : orders.filter(o => o.eventId === analyticsEventId);

  const totalSales = filteredOrdersForAnalytics.reduce((sum, o) => sum + o.totalAmount, 0);
  const totalOrders = filteredOrdersForAnalytics.length;
  const avgOrderValue = totalOrders > 0 ? totalSales / totalOrders : 0;
  const activeEventsCount = events.filter((e) => e.isActive).length;

  const fullTableCount = filteredOrdersForAnalytics.filter((o) => o.paymentType === 'full').length;
  const individualSplitCount = filteredOrdersForAnalytics.filter((o) => o.paymentType === 'individual').length;
  const totalPaymentTypeCount = fullTableCount + individualSplitCount;
  const fullTablePct = totalPaymentTypeCount > 0 ? Math.round((fullTableCount / totalPaymentTypeCount) * 100) : 0;
  const individualSplitPct = totalPaymentTypeCount > 0 ? Math.round((individualSplitCount / totalPaymentTypeCount) * 100) : 0;

  const statusCounts = filteredOrdersForAnalytics.reduce(
    (acc, o) => {
      const status = o.status.toLowerCase();
      if (status === 'delivered') acc.delivered++;
      else if (status === 'preparing') acc.preparing++;
      else if (status === 'confirmed' || status === 'pending') acc.active++;
      return acc;
    },
    { delivered: 0, preparing: 0, active: 0 }
  );

  const itemSales: { [name: string]: { quantity: number; revenue: number } } = {};
  filteredOrdersForAnalytics.forEach((o) => {
    o.itemsSnapshot.forEach((item) => {
      if (!itemSales[item.name]) {
        itemSales[item.name] = { quantity: 0, revenue: 0 };
      }
      itemSales[item.name].quantity += item.quantity;
      itemSales[item.name].revenue += item.price * item.quantity;
    });
  });

  const topSellingItems = Object.entries(itemSales)
    .map(([name, data]) => ({ name, ...data }))
    .sort((a, b) => b.quantity - a.quantity)
    .slice(0, 5);

  const exportOrdersToCSV = () => {
    if (orders.length === 0) {
      alert('No orders available to export.');
      return;
    }

    const headers = [
      'Order ID',
      'Date & Time',
      'Event Name',
      'Table/Location',
      'Join Code',
      'Payer',
      'Payment Type',
      'Items (Qty x Name - Member)',
      'Total Amount (NGN)',
      'Status',
      'Payment Reference'
    ];

    const rows = orders.map((o) => {
      const itemsList = o.itemsSnapshot
        .map((item) => `${item.quantity}x ${item.name} (${item.memberName})`)
        .join('; ');

      return [
        o._id,
        `"${new Date(o.createdAt).toLocaleString().replace(/"/g, '""')}"`,
        `"${(o.eventName || 'Unknown Event').replace(/"/g, '""')}"`,
        `"${(o.tableLocation || 'Unknown').replace(/"/g, '""')}"`,
        `"${(o.joinCode || 'N/A').replace(/"/g, '""')}"`,
        `"${(o.paidBy || 'Unknown').replace(/"/g, '""')}"`,
        o.paymentType,
        `"${itemsList.replace(/"/g, '""')}"`,
        o.totalAmount,
        o.status,
        `"${(o.paymentRef || 'N/A').replace(/"/g, '""')}"`
      ];
    });

    const csvContent = [
      headers.join(','),
      ...rows.map((row) => row.join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `genesis_eats_orders_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="bg-background text-on-background h-screen flex overflow-hidden">

      {/* ── Mobile Drawer Backdrop ───────────────────────────────────────── */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 md:hidden"
          onClick={() => setDrawerOpen(false)}
        />
      )}

      {/* ── Navigation Drawer ─────────────────────────────────────────────
           Desktop: always visible fixed sidebar
           Mobile:  slides in from left, overlays content                   */}
      <aside
        className={`
          fixed left-0 top-0 h-full z-50 w-72 bg-inverse-surface shadow-xl text-surface
          flex flex-col transition-transform duration-300 ease-in-out
          ${drawerOpen ? 'translate-x-0' : '-translate-x-full'}
          md:translate-x-0 md:shadow-md
        `}
      >
        {/* Drawer Header */}
        <div className="px-xl py-xl border-b border-surface-variant/10 flex items-start justify-between">
          <div>
            <div className="flex items-center gap-sm mb-xs">
              <img src="/genesis-logo1.png" alt="Genesis Logo" className="h-10 w-auto object-contain bg-white/10 p-1.5 rounded border border-white/10" />
            </div>
            <div className="mt-xl flex items-center gap-md">
              <div className="w-12 h-12 rounded-full bg-secondary flex items-center justify-center text-on-secondary font-bold shrink-0">
                AD
              </div>
              <div>
                <p className="font-sans text-label-md text-surface font-bold">Genesis Admin</p>
                <p className="text-xs text-surface-variant/60 font-medium uppercase tracking-widest">
                  Owner Role
                </p>
              </div>
            </div>
          </div>
          {/* Close button — mobile only */}
          <button
            onClick={() => setDrawerOpen(false)}
            className="md:hidden p-1 text-surface-variant hover:text-surface transition-colors mt-1"
            aria-label="Close menu"
          >
            <span className="material-symbols-outlined text-[24px]">close</span>
          </button>
        </div>

        {/* Nav Links */}
        <nav className="flex-grow mt-lg px-md overflow-y-auto custom-scrollbar">
          <ul className="space-y-sm">
            {navItems.map(({ tab, icon, label }) => (
              <li key={tab}>
                <button
                  onClick={() => navigateTo(tab)}
                  className={`flex items-center gap-md w-full px-md py-sm rounded-lg transition-colors font-bold ${
                    activeTab === tab
                      ? 'text-secondary-fixed bg-secondary-fixed/10 border-l-4 border-secondary-fixed'
                      : 'text-surface-variant hover:bg-surface-container-high/10'
                  }`}
                >
                  <span className="material-symbols-outlined">{icon}</span>
                  <span className="font-sans text-label-md">{label}</span>
                </button>
              </li>
            ))}
          </ul>
        </nav>

        {/* Sign Out */}
        <div className="p-lg border-t border-surface-variant/10">
          <button
            onClick={handleSignOut}
            className="flex items-center gap-md w-full px-md py-sm text-surface-variant hover:text-error transition-colors font-bold"
          >
            <span className="material-symbols-outlined">logout</span>
            <span className="font-sans text-label-md uppercase tracking-widest">Sign Out</span>
          </button>
        </div>
      </aside>

      {/* ── Main Content Area ──────────────────────────────────────────────── */}
      <main className="flex-grow ml-0 md:ml-72 h-full flex flex-col overflow-hidden bg-surface">

        {/* Top App Bar */}
        <header className="h-16 md:h-20 bg-primary flex justify-between items-center px-container-margin shadow-sm z-30 text-on-primary shrink-0">
          <div className="flex items-center gap-md">
            {/* Hamburger — mobile only */}
            <button
              onClick={() => setDrawerOpen(true)}
              className="md:hidden p-1 -ml-1 rounded-lg text-on-primary hover:bg-white/10 transition-colors active:scale-95"
              aria-label="Open menu"
            >
              <span className="material-symbols-outlined text-[28px]">menu</span>
            </button>
            <h2 className="font-sans text-label-md md:text-headline-sm font-bold uppercase tracking-wide truncate">
              {tabLabel[activeTab]}
            </h2>
          </div>
          {/* Sign out shortcut on mobile header */}
          <button
            onClick={handleSignOut}
            className="md:hidden flex items-center text-on-primary/70 hover:text-on-primary gap-1 transition-colors"
            aria-label="Sign out"
          >
            <span className="material-symbols-outlined text-[22px]">logout</span>
          </button>
        </header>

        {/* ── Scrollable Canvas ──────────────────────────────────────────── */}
        <div className="flex-1 overflow-y-auto p-container-margin custom-scrollbar pb-24 md:pb-8">

          {/* ══════════ ANALYTICS TAB ══════════ */}
          {activeTab === 'analytics' && (
            <div className="space-y-lg">
              {/* Header & Filter */}
              <div className="flex justify-between items-start sm:items-center flex-wrap gap-lg">
                <div>
                  <h3 className="font-sans text-headline-sm font-bold">Catering Insights</h3>
                  <p className="text-body-md text-on-surface-variant font-sans">
                    Real-time transaction statistics, split tendencies, and menu performance.
                  </p>
                </div>
                <div className="flex items-center gap-xs w-full sm:w-auto">
                  <label className="font-sans text-label-sm font-bold text-on-surface-variant shrink-0 font-sans">Filter Event:</label>
                  <select
                    value={analyticsEventId}
                    onChange={(e) => setAnalyticsEventId(e.target.value)}
                    className="flex-1 sm:flex-none bg-surface-container-low border border-surface-variant rounded-lg px-md py-sm font-sans text-body-md text-on-surface outline-none min-w-[160px]"
                  >
                    <option value="all">All Events</option>
                    {events.map((e) => (
                      <option key={e._id} value={e._id}>
                        {e.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* KPI Cards Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-md">
                {/* Total Revenue */}
                <div className="bg-surface-container-lowest p-lg rounded-xl border border-surface-variant/40 shadow-sm flex flex-col justify-between h-32 hover:shadow-md transition-shadow">
                  <div className="flex justify-between items-center text-on-surface-variant">
                    <span className="font-sans text-label-md font-bold uppercase tracking-widest text-xs">Total Sales</span>
                    <span className="material-symbols-outlined text-secondary">payments</span>
                  </div>
                  <div className="space-y-xs">
                    <h4 className="font-sans text-headline-lg font-extrabold text-primary">
                      ₦{totalSales.toLocaleString()}
                    </h4>
                    <p className="text-xs text-on-surface-variant font-sans">Gross payments collected</p>
                  </div>
                </div>

                {/* Total Orders */}
                <div className="bg-surface-container-lowest p-lg rounded-xl border border-surface-variant/40 shadow-sm flex flex-col justify-between h-32 hover:shadow-md transition-shadow">
                  <div className="flex justify-between items-center text-on-surface-variant">
                    <span className="font-sans text-label-md font-bold uppercase tracking-widest text-xs">Total Orders</span>
                    <span className="material-symbols-outlined text-secondary">receipt_long</span>
                  </div>
                  <div className="space-y-xs">
                    <h4 className="font-sans text-headline-lg font-extrabold text-on-surface">
                      {totalOrders}
                    </h4>
                    <p className="text-xs text-on-surface-variant font-sans">Successful transactions</p>
                  </div>
                </div>

                {/* Average Order Value (AOV) */}
                <div className="bg-surface-container-lowest p-lg rounded-xl border border-surface-variant/40 shadow-sm flex flex-col justify-between h-32 hover:shadow-md transition-shadow">
                  <div className="flex justify-between items-center text-on-surface-variant">
                    <span className="font-sans text-label-md font-bold uppercase tracking-widest text-xs">Avg Ticket Value</span>
                    <span className="material-symbols-outlined text-secondary">calculate</span>
                  </div>
                  <div className="space-y-xs">
                    <h4 className="font-sans text-headline-lg font-extrabold text-on-surface">
                      ₦{Math.round(avgOrderValue).toLocaleString()}
                    </h4>
                    <p className="text-xs text-on-surface-variant font-sans">Average spend per table</p>
                  </div>
                </div>

                {/* Active Events */}
                <div className="bg-surface-container-lowest p-lg rounded-xl border border-surface-variant/40 shadow-sm flex flex-col justify-between h-32 hover:shadow-md transition-shadow">
                  <div className="flex justify-between items-center text-on-surface-variant">
                    <span className="font-sans text-label-md font-bold uppercase tracking-widest text-xs">Active Events</span>
                    <span className="material-symbols-outlined text-secondary">campaign</span>
                  </div>
                  <div className="space-y-xs">
                    <h4 className="font-sans text-headline-lg font-extrabold text-on-surface">
                      {activeEventsCount}
                    </h4>
                    <p className="text-xs text-on-surface-variant font-sans">Live client catalogs</p>
                  </div>
                </div>
              </div>

              {/* Insights Rows */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-lg">
                {/* Top Selling Items (Left) */}
                <div className="bg-surface-container-lowest p-lg rounded-xl border border-surface-variant/40 shadow-sm space-y-md">
                  <div className="border-b border-surface-variant/20 pb-sm">
                    <h4 className="font-sans text-headline-sm font-bold flex items-center gap-sm">
                      <span className="material-symbols-outlined text-secondary">trending_up</span>
                      Top Performing Items
                    </h4>
                  </div>
                  <div className="space-y-md">
                    {topSellingItems.length === 0 ? (
                      <p className="text-center py-lg text-on-surface-variant italic font-sans text-body-md">No items sold yet.</p>
                    ) : (
                      topSellingItems.map((item, idx) => (
                        <div key={idx} className="flex justify-between items-center py-sm border-b border-surface-variant/10 last:border-0">
                          <div className="flex items-center gap-md">
                            <span className="w-6 h-6 rounded-full bg-primary-fixed/20 text-primary flex items-center justify-center font-bold text-xs font-sans shrink-0">
                              {idx + 1}
                            </span>
                            <div>
                              <p className="font-sans text-label-md font-bold text-on-surface">{item.name}</p>
                              <p className="text-xs text-on-surface-variant font-sans font-medium">{item.quantity} units sold</p>
                            </div>
                          </div>
                          <span className="font-sans text-label-md text-primary font-bold">₦{item.revenue.toLocaleString()}</span>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* Operations & Splits (Right) */}
                <div className="space-y-md">
                  {/* Payment Splitting Trends */}
                  <div className="bg-surface-container-lowest p-lg rounded-xl border border-surface-variant/40 shadow-sm space-y-md">
                    <div className="border-b border-surface-variant/20 pb-sm">
                      <h4 className="font-sans text-headline-sm font-bold flex items-center gap-sm">
                        <span className="material-symbols-outlined text-secondary">call_split</span>
                        Payment Split Ratios
                      </h4>
                    </div>
                    {totalOrders === 0 ? (
                      <p className="text-center py-lg text-on-surface-variant italic font-sans text-body-md">No payments recorded.</p>
                    ) : (
                      <div className="space-y-lg font-sans">
                        <div className="space-y-xs">
                          <div className="flex justify-between text-label-md font-bold">
                            <span className="text-on-surface">Full Table Payments</span>
                            <span className="text-primary">{fullTableCount} ({fullTablePct}%)</span>
                          </div>
                          <div className="w-full h-3 bg-surface-container rounded-full overflow-hidden font-sans">
                            <div className="h-full bg-secondary transition-all" style={{ width: `${fullTablePct}%` }}></div>
                          </div>
                        </div>

                        <div className="space-y-xs">
                          <div className="flex justify-between text-label-md font-bold">
                            <span className="text-on-surface">Individual Split Payments</span>
                            <span className="text-primary">{individualSplitCount} ({individualSplitPct}%)</span>
                          </div>
                          <div className="w-full h-3 bg-surface-container rounded-full overflow-hidden font-sans">
                            <div className="h-full bg-primary transition-all" style={{ width: `${individualSplitPct}%` }}></div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Order Status Funnel */}
                  <div className="bg-surface-container-lowest p-lg rounded-xl border border-surface-variant/40 shadow-sm space-y-md">
                    <div className="border-b border-surface-variant/20 pb-sm">
                      <h4 className="font-sans text-headline-sm font-bold flex items-center gap-sm">
                        <span className="material-symbols-outlined text-secondary">assignment_turned_in</span>
                        Order Fulfillment Status
                      </h4>
                    </div>
                    {totalOrders === 0 ? (
                      <p className="text-center py-lg text-on-surface-variant italic font-sans text-body-md">No orders processed.</p>
                    ) : (
                      <div className="grid grid-cols-3 gap-md text-center font-sans">
                        <div className="bg-surface-container p-md rounded-lg space-y-xs">
                          <p className="text-headline-md font-extrabold text-on-surface">{statusCounts.active}</p>
                          <p className="text-xs text-on-surface-variant font-bold uppercase tracking-widest font-sans">Active/Paid</p>
                        </div>
                        <div className="bg-surface-container p-md rounded-lg space-y-xs">
                          <p className="text-headline-md font-extrabold text-secondary">{statusCounts.preparing}</p>
                          <p className="text-xs text-on-surface-variant font-bold uppercase tracking-widest font-sans">Preparing</p>
                        </div>
                        <div className="bg-surface-container p-md rounded-lg space-y-xs">
                          <p className="text-headline-md font-extrabold text-on-surface-variant">{statusCounts.delivered}</p>
                          <p className="text-xs text-on-surface-variant font-bold uppercase tracking-widest font-sans">Delivered</p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ══════════ EVENTS TAB ══════════ */}
          {activeTab === 'events' && (
            <div className="space-y-lg">
              <div className="flex justify-between items-start sm:items-center flex-wrap gap-4">
                <div>
                  <h3 className="font-sans text-headline-sm font-bold">Catered Events</h3>
                  <p className="text-body-md text-on-surface-variant">
                    Create, manage, and toggle events on the platform.
                  </p>
                </div>
                <button
                  onClick={() => setShowEventModal(true)}
                  className="bg-secondary text-on-secondary px-lg py-sm rounded-lg font-bold flex items-center gap-sm shadow-sm hover:bg-secondary-fixed-dim active:scale-95 transition-all"
                >
                  <span className="material-symbols-outlined text-[20px]">add</span>
                  <span>Create Event</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-md">
                {events.map((event) => (
                  <div
                    key={event._id}
                    className="bg-surface-container-lowest p-lg rounded-xl border border-surface-variant/40 shadow-sm flex flex-col gap-lg"
                  >
                    <div className="flex justify-between items-start gap-md">
                      <div className="space-y-1 min-w-0">
                        <h4 className="font-sans text-headline-sm font-bold text-on-surface truncate">{event.name}</h4>
                        <p className="text-on-surface-variant font-sans text-body-md">
                          {new Date(event.date).toLocaleDateString()}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className={`text-[11px] uppercase font-bold tracking-wider ${event.isActive ? 'text-primary' : 'text-on-surface-variant/60'}`}>
                          {event.isActive ? 'Active' : 'Inactive'}
                        </span>
                        <button
                          onClick={() => toggleEventActive(event)}
                          className={`w-10 h-5 rounded-full p-0.5 transition-colors duration-200 focus:outline-none shrink-0 ${
                            event.isActive ? 'bg-secondary' : 'bg-surface-dim'
                          }`}
                        >
                          <div
                            className={`w-4 h-4 rounded-full bg-white shadow-sm transform transition-transform duration-200 ${
                              event.isActive ? 'translate-x-5' : 'translate-x-0'
                            }`}
                          />
                        </button>
                      </div>
                    </div>

                    {/* Features Toggle Panel */}
                    <div className="pt-md border-t border-surface-variant/10 flex flex-col gap-md">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-sm">
                        {/* Payments Toggle */}
                        <div className="flex items-center justify-between p-sm bg-surface-container-low rounded-lg font-sans">
                          <div className="flex flex-col">
                            <span className="text-xs font-bold text-on-surface">Require Payment</span>
                            <span className="text-[10px] text-on-surface-variant">Paystack billing</span>
                          </div>
                          <button
                            onClick={() => toggleEventFeature(event, 'requirePayment')}
                            className={`w-8 h-4.5 rounded-full p-0.5 transition-colors duration-200 focus:outline-none ${
                              event.requirePayment !== false ? 'bg-secondary' : 'bg-surface-dim'
                            }`}
                          >
                            <div
                              className={`w-3.5 h-3.5 rounded-full bg-white shadow-sm transform transition-transform duration-200 ${
                                event.requirePayment !== false ? 'translate-x-3.5' : 'translate-x-0'
                              }`}
                            />
                          </button>
                        </div>

                        {/* Images Toggle */}
                        <div className="flex items-center justify-between p-sm bg-surface-container-low rounded-lg font-sans">
                          <div className="flex flex-col">
                            <span className="text-xs font-bold text-on-surface">Show Images</span>
                            <span className="text-[10px] text-on-surface-variant">Display photos</span>
                          </div>
                          <button
                            onClick={() => toggleEventFeature(event, 'showImages')}
                            className={`w-8 h-4.5 rounded-full p-0.5 transition-colors duration-200 focus:outline-none ${
                              event.showImages !== false ? 'bg-secondary' : 'bg-surface-dim'
                            }`}
                          >
                            <div
                              className={`w-3.5 h-3.5 rounded-full bg-white shadow-sm transform transition-transform duration-200 ${
                                event.showImages !== false ? 'translate-x-3.5' : 'translate-x-0'
                              }`}
                            />
                          </button>
                        </div>

                        {/* Show Descriptions Toggle */}
                        <div className="flex items-center justify-between p-sm bg-surface-container-low rounded-lg font-sans">
                          <div className="flex flex-col">
                            <span className="text-xs font-bold text-on-surface">Show Descriptions</span>
                            <span className="text-[10px] text-on-surface-variant">Display details</span>
                          </div>
                          <button
                            onClick={() => toggleEventFeature(event, 'showDescriptions')}
                            className={`w-8 h-4.5 rounded-full p-0.5 transition-colors duration-200 focus:outline-none ${
                              event.showDescriptions !== false ? 'bg-secondary' : 'bg-surface-dim'
                            }`}
                          >
                            <div
                              className={`w-3.5 h-3.5 rounded-full bg-white shadow-sm transform transition-transform duration-200 ${
                                event.showDescriptions !== false ? 'translate-x-3.5' : 'translate-x-0'
                              }`}
                            />
                          </button>
                        </div>

                        {/* Frosted Glass Toggle */}
                        <div className="flex items-center justify-between p-sm bg-surface-container-low rounded-lg font-sans">
                          <div className="flex flex-col">
                            <span className="text-xs font-bold text-on-surface">Frosted Glass</span>
                            <span className="text-[10px] text-on-surface-variant">Blur effect theme</span>
                          </div>
                          <button
                            onClick={() => toggleEventFeature(event, 'useFrostedGlass')}
                            className={`w-8 h-4.5 rounded-full p-0.5 transition-colors duration-200 focus:outline-none ${
                              event.useFrostedGlass === true ? 'bg-secondary' : 'bg-surface-dim'
                            }`}
                          >
                            <div
                              className={`w-3.5 h-3.5 rounded-full bg-white shadow-sm transform transition-transform duration-200 ${
                                event.useFrostedGlass === true ? 'translate-x-3.5' : 'translate-x-0'
                              }`}
                            />
                          </button>
                        </div>
                      </div>

                      {/* Background image upload */}
                      <div className="flex flex-col gap-xs font-sans mt-xs">
                        <span className="text-xs font-bold text-on-surface">Event Background Image</span>
                        <div className="flex gap-md items-center">
                          <input
                            type="file"
                            accept="image/*"
                            onChange={async (e) => {
                              const file = e.target.files?.[0];
                              if (!file) return;
                              const formData = new FormData();
                              formData.append('file', file);
                              try {
                                const uploadRes = await fetch('/api/upload', {
                                  method: 'POST',
                                  body: formData
                                });
                                const data = await uploadRes.json();
                                if (uploadRes.ok) {
                                  handleUpdateEventBackground(event, data.url);
                                } else {
                                  alert(data.error || 'Upload failed');
                                }
                              } catch (err) {
                                console.error(err);
                                alert('Error uploading file');
                              }
                            }}
                            className="hidden"
                            id={`event-bg-file-${event._id}`}
                          />
                          <label
                            htmlFor={`event-bg-file-${event._id}`}
                            className="bg-surface-container-low border border-surface-variant rounded-lg px-md py-sm font-sans text-xs font-bold text-primary cursor-pointer hover:bg-surface-container active:scale-95 transition-all select-none"
                          >
                            Upload Image File
                          </label>
                          {event.backgroundUrl && (
                            <span className="text-[11px] text-on-surface-variant truncate max-w-[200px]">
                              Active: {event.backgroundUrl.split('/').pop()}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
                {events.length === 0 && (
                  <div className="col-span-2 text-center py-xl text-on-surface-variant italic">
                    No events yet. Create your first event.
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ══════════ MENU MANAGEMENT TAB ══════════ */}
          {activeTab === 'menu' && (
            <div className="space-y-lg">
              <div className="flex justify-between items-start sm:items-center flex-wrap gap-lg">
                <div>
                  <h3 className="font-sans text-headline-sm font-bold">Catering Catalog</h3>
                  <p className="text-body-md text-on-surface-variant">
                    Manage food categories, items, and pricing for guests.
                  </p>
                </div>
                <div className="flex gap-md items-center flex-wrap w-full sm:w-auto">
                  <div className="flex items-center gap-xs flex-1 sm:flex-none">
                    <label className="font-sans text-label-sm font-bold text-on-surface-variant shrink-0">Event:</label>
                    <select
                      value={selectedEventId}
                      onChange={(e) => setSelectedEventId(e.target.value)}
                      className="flex-1 bg-surface-container-low border border-surface-variant rounded-lg p-sm font-sans text-body-md text-on-surface outline-none"
                    >
                      {events.map((e) => (
                        <option key={e._id} value={e._id}>
                          {e.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <button
                    disabled={!selectedEventId}
                    onClick={() => {
                      resetMenuForm();
                      setShowMenuModal(true);
                    }}
                    className="bg-secondary text-on-secondary px-lg py-sm rounded-lg font-bold flex items-center gap-sm shadow-sm hover:bg-secondary-fixed-dim disabled:opacity-50 active:scale-95 transition-all"
                  >
                    <span className="material-symbols-outlined text-[20px]">add</span>
                    <span>Add Item</span>
                  </button>
                </div>
              </div>

              {selectedEventId ? (
                <>
                  {/* Desktop table */}
                  <div className="hidden md:block bg-surface-container-lowest rounded-xl shadow-[0_4px_16px_0_rgba(46,49,50,0.08)] overflow-hidden border border-surface-variant/40">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-surface-container border-b border-surface-variant/20">
                            <th className="px-lg py-md font-sans text-label-sm text-on-surface-variant uppercase tracking-wider font-bold">Image</th>
                            <th className="px-lg py-md font-sans text-label-sm text-on-surface-variant uppercase tracking-wider font-bold">Name</th>
                            <th className="px-lg py-md font-sans text-label-sm text-on-surface-variant uppercase tracking-wider font-bold">Category</th>
                            <th className="px-lg py-md font-sans text-label-sm text-on-surface-variant uppercase tracking-wider font-bold">Price</th>
                            <th className="px-lg py-md font-sans text-label-sm text-on-surface-variant uppercase tracking-wider font-bold">Availability</th>
                            <th className="px-lg py-md font-sans text-label-sm text-on-surface-variant uppercase tracking-wider font-bold text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-surface-variant/10">
                          {menuItems.map((item) => (
                            <tr key={item._id} className="hover:bg-surface-container-low/40 transition-colors">
                              <td className="px-lg py-md">
                                <div className="w-16 h-12 rounded-lg bg-surface-container-high overflow-hidden shadow-sm shrink-0">
                                  <img className="w-full h-full object-cover" src={item.imageUrl} alt={item.name} />
                                </div>
                              </td>
                              <td className="px-lg py-md font-sans text-body-md font-bold text-on-surface">{item.name}</td>
                              <td className="px-lg py-md font-sans text-body-md text-on-surface-variant">{item.category}</td>
                              <td className="px-lg py-md font-sans text-body-md font-bold text-primary">₦{item.price.toLocaleString()}</td>
                              <td className="px-lg py-md">
                                <div className="flex items-center gap-2">
                                  <button
                                    onClick={() => toggleItemAvailability(item)}
                                    className={`w-10 h-5 rounded-full p-0.5 transition-colors duration-200 focus:outline-none ${item.isAvailable ? 'bg-secondary' : 'bg-surface-dim'}`}
                                  >
                                    <div className={`w-4 h-4 rounded-full bg-white shadow-sm transform transition-transform duration-200 ${item.isAvailable ? 'translate-x-5' : 'translate-x-0'}`} />
                                  </button>
                                  <span className="font-sans text-label-sm">{item.isAvailable ? 'Available' : 'Sold Out'}</span>
                                </div>
                              </td>
                              <td className="px-lg py-md text-right space-x-md">
                                <button onClick={() => startEditMenuItem(item)} className="text-secondary hover:text-secondary-fixed-dim">
                                  <span className="material-symbols-outlined text-[20px]">edit</span>
                                </button>
                                <button onClick={() => handleDeleteMenuItem(item._id)} className="text-primary hover:text-primary-container">
                                  <span className="material-symbols-outlined text-[20px]">delete</span>
                                </button>
                              </td>
                            </tr>
                          ))}
                          {menuItems.length === 0 && (
                            <tr>
                              <td colSpan={6} className="px-lg py-xl text-center text-on-surface-variant italic">
                                No menu items yet. Add some items to populate the catalog.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Mobile card list */}
                  <div className="md:hidden space-y-md">
                    {menuItems.length === 0 && (
                      <p className="text-center py-xl text-on-surface-variant italic">
                        No menu items yet. Add some items to populate the catalog.
                      </p>
                    )}
                    {menuItems.map((item) => (
                      <div key={item._id} className="bg-surface-container-lowest rounded-xl border border-surface-variant/40 shadow-sm overflow-hidden flex gap-md p-md items-start">
                        <div className="w-20 h-16 rounded-lg bg-surface-container-high overflow-hidden shadow-sm shrink-0">
                          <img className="w-full h-full object-cover" src={item.imageUrl} alt={item.name} />
                        </div>
                        <div className="flex-1 min-w-0 space-y-1">
                          <div className="flex items-start justify-between gap-2">
                            <p className="font-sans text-label-md font-bold text-on-surface truncate">{item.name}</p>
                            <span className="font-sans text-label-md font-bold text-primary shrink-0">₦{item.price.toLocaleString()}</span>
                          </div>
                          <p className="font-sans text-xs text-on-surface-variant">{item.category}</p>
                          <div className="flex items-center justify-between pt-1">
                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => toggleItemAvailability(item)}
                                className={`w-9 h-[18px] rounded-full p-0.5 transition-colors duration-200 ${item.isAvailable ? 'bg-secondary' : 'bg-surface-dim'}`}
                              >
                                <div className={`w-3.5 h-3.5 rounded-full bg-white shadow-sm transform transition-transform duration-200 ${item.isAvailable ? 'translate-x-[18px]' : 'translate-x-0'}`} />
                              </button>
                              <span className="font-sans text-xs text-on-surface-variant">{item.isAvailable ? 'Available' : 'Sold Out'}</span>
                            </div>
                            <div className="flex gap-md">
                              <button onClick={() => startEditMenuItem(item)} className="text-secondary">
                                <span className="material-symbols-outlined text-[20px]">edit</span>
                              </button>
                              <button onClick={() => handleDeleteMenuItem(item._id)} className="text-primary">
                                <span className="material-symbols-outlined text-[20px]">delete</span>
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <div className="text-center py-xl text-on-surface-variant font-medium">
                  Please create or select an event first.
                </div>
              )}
            </div>
          )}

          {/* ══════════ ORDERS HISTORY TAB ══════════ */}
          {activeTab === 'orders' && (
            <div className="space-y-lg">
              <div className="flex justify-between items-start sm:items-center flex-wrap gap-4">
                <div>
                  <h3 className="font-sans text-headline-sm font-bold">Catering Orders</h3>
                  <p className="text-body-md text-on-surface-variant font-sans">
                    Verify transaction details, tables, and tracking history.
                  </p>
                </div>
                <button
                  onClick={exportOrdersToCSV}
                  className="bg-secondary text-on-secondary px-lg py-sm rounded-lg font-bold flex items-center gap-sm shadow-sm hover:bg-secondary-fixed-dim active:scale-95 transition-all font-sans"
                >
                  <span className="material-symbols-outlined text-[20px]">download</span>
                  <span>Export CSV</span>
                </button>
              </div>

              {/* Desktop table */}
              <div className="hidden md:block bg-surface-container-lowest rounded-xl shadow-[0_4px_16px_0_rgba(46,49,50,0.08)] overflow-hidden border border-surface-variant/40">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-surface-container border-b border-surface-variant/20">
                        <th className="px-lg py-md font-sans text-label-sm text-on-surface-variant uppercase tracking-wider font-bold">Table / Location</th>
                        <th className="px-lg py-md font-sans text-label-sm text-on-surface-variant uppercase tracking-wider font-bold">Event</th>
                        <th className="px-lg py-md font-sans text-label-sm text-on-surface-variant uppercase tracking-wider font-bold">Payer / Split</th>
                        <th className="px-lg py-md font-sans text-label-sm text-on-surface-variant uppercase tracking-wider font-bold">Items</th>
                        <th className="px-lg py-md font-sans text-label-sm text-on-surface-variant uppercase tracking-wider font-bold">Total</th>
                        <th className="px-lg py-md font-sans text-label-sm text-on-surface-variant uppercase tracking-wider font-bold">Status</th>
                        <th className="px-lg py-md font-sans text-label-sm text-on-surface-variant uppercase tracking-wider font-bold">Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-surface-variant/10 font-sans text-body-md">
                      {orders.map((order) => (
                        <tr key={order._id} className="hover:bg-surface-container-low/40">
                          <td className="px-lg py-md">
                            <span className="font-bold">{order.tableLocation}</span>
                            <span className="text-xs text-on-surface-variant font-mono block">Code: {order.joinCode}</span>
                          </td>
                          <td className="px-lg py-md text-on-surface-variant font-medium">{order.eventName}</td>
                          <td className="px-lg py-md">
                            <span className="font-bold text-on-surface">{order.paidBy}</span>
                            <span className="text-xs bg-surface-container text-on-surface-variant px-2 py-0.5 rounded capitalize block mt-1 w-max">{order.paymentType}</span>
                          </td>
                          <td className="px-lg py-md text-xs">
                            <ul className="list-disc pl-4 space-y-0.5 text-on-surface-variant">
                              {order.itemsSnapshot.map((item, idx) => (
                                <li key={idx}>{item.quantity}x {item.name} ({item.memberName})</li>
                              ))}
                            </ul>
                          </td>
                          <td className="px-lg py-md font-bold text-primary">₦{order.totalAmount.toLocaleString()}</td>
                          <td className="px-lg py-md">
                            <span className={`px-2.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
                              order.status === 'delivered'
                                ? 'bg-surface-container-high text-on-surface-variant'
                                : 'bg-secondary-container text-on-secondary-container'
                            }`}>
                              {order.status}
                            </span>
                          </td>
                          <td className="px-lg py-md text-on-surface-variant text-sm">{new Date(order.createdAt).toLocaleString()}</td>
                        </tr>
                      ))}
                      {orders.length === 0 && (
                        <tr>
                          <td colSpan={7} className="px-lg py-xl text-center text-on-surface-variant italic">
                            No orders found in the database.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Mobile order cards */}
              <div className="md:hidden space-y-md">
                {orders.length === 0 && (
                  <p className="text-center py-xl text-on-surface-variant italic">No orders found.</p>
                )}
                {orders.map((order) => (
                  <div key={order._id} className="bg-surface-container-lowest rounded-xl border border-surface-variant/40 shadow-sm p-md space-y-sm">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-sans font-bold text-on-surface">{order.tableLocation}</p>
                        <p className="text-xs text-on-surface-variant font-mono">Code: {order.joinCode}</p>
                      </div>
                      <span className={`px-2.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider shrink-0 ${
                        order.status === 'delivered'
                          ? 'bg-surface-container-high text-on-surface-variant'
                          : 'bg-secondary-container text-on-secondary-container'
                      }`}>
                        {order.status}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-on-surface-variant">{order.eventName}</span>
                      <span className="font-bold text-primary">₦{order.totalAmount.toLocaleString()}</span>
                    </div>
                    <div className="text-xs text-on-surface-variant space-y-0.5">
                      <p><span className="font-bold text-on-surface">Paid by:</span> {order.paidBy} <span className="capitalize bg-surface-container px-1.5 py-0.5 rounded ml-1">{order.paymentType}</span></p>
                      <ul className="list-disc pl-4 pt-1 space-y-0.5">
                        {order.itemsSnapshot.map((item, idx) => (
                          <li key={idx}>{item.quantity}x {item.name} ({item.memberName})</li>
                        ))}
                      </ul>
                    </div>
                    <p className="text-xs text-on-surface-variant/60">{new Date(order.createdAt).toLocaleString()}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>
      </main>

      {/* ── Mobile Bottom Tab Bar ─────────────────────────────────────────── */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-30 flex justify-around items-center bg-inverse-surface border-t border-surface-variant/10 shadow-[0_-4px_16px_0_rgba(0,0,0,0.15)] px-2 py-1">
        {navItems.map(({ tab, icon, label }) => (
          <button
            key={tab}
            onClick={() => navigateTo(tab)}
            className={`flex flex-col items-center justify-center gap-0.5 px-3 py-2 rounded-xl transition-colors ${
              activeTab === tab ? 'text-secondary-fixed' : 'text-surface-variant'
            }`}
          >
            <span className={`material-symbols-outlined text-[24px] ${activeTab === tab ? '[font-variation-settings:"FILL"_1]' : ''}`}>
              {icon}
            </span>
            <span className="font-sans text-[10px] font-bold uppercase tracking-wider">{label.split(' ')[0]}</span>
          </button>
        ))}
      </nav>

      {/* ══════════ CREATE EVENT MODAL ══════════ */}
      {showEventModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-gutter scrim-blur">
          <div className="bg-surface-container-lowest w-full max-w-md rounded-xl p-xl shadow-lg border border-surface-variant/30 space-y-md success-checkmark-animation">
            <div className="flex items-center justify-between">
              <h3 className="font-sans text-headline-sm font-bold text-on-surface">Create New Event</h3>
              <button onClick={() => setShowEventModal(false)} className="text-on-surface-variant hover:text-on-surface">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <form onSubmit={handleCreateEvent} className="space-y-md text-left">
              <div className="space-y-xs">
                <label className="font-sans text-label-sm text-on-surface-variant font-bold">Event Name</label>
                <input
                  type="text"
                  value={eventName}
                  onChange={(e) => setEventName(e.target.value)}
                  className="w-full bg-surface-container-low border-none rounded-lg p-md font-sans text-body-md focus:ring-1 focus:ring-secondary transition-all outline-none"
                  placeholder="e.g. Corporate Gala Dinner"
                  required
                />
              </div>
              <div className="space-y-xs font-sans">
                <label className="text-label-sm text-on-surface-variant font-bold">Background Image</label>
                <div className="flex gap-md items-center">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const formData = new FormData();
                      formData.append('file', file);
                      try {
                        const uploadRes = await fetch('/api/upload', {
                          method: 'POST',
                          body: formData
                        });
                        const data = await uploadRes.json();
                        if (uploadRes.ok) {
                          setEventBackgroundUrl(data.url);
                        } else {
                          alert(data.error || 'Upload failed');
                        }
                      } catch (err) {
                        console.error(err);
                        alert('Error uploading file');
                      }
                    }}
                    className="hidden"
                    id="event-bg-file"
                  />
                  <label
                    htmlFor="event-bg-file"
                    className="bg-surface-container-low border border-surface-variant rounded-lg px-md py-sm text-xs font-bold text-primary cursor-pointer hover:bg-surface-container active:scale-95 transition-all select-none"
                  >
                    Choose Image File
                  </label>
                  {eventBackgroundUrl && (
                    <span className="text-[11px] text-on-surface-variant truncate max-w-[200px]">
                      Selected: {eventBackgroundUrl.split('/').pop()}
                    </span>
                  )}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-md pt-sm">
                <label className="flex items-center gap-sm cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={eventRequirePayment}
                    onChange={(e) => setEventRequirePayment(e.target.checked)}
                    className="w-5 h-5 rounded border-surface-variant text-secondary focus:ring-secondary accent-secondary"
                  />
                  <div className="flex flex-col font-sans">
                    <span className="text-label-sm font-bold text-on-surface">Require Payment</span>
                    <span className="text-[10px] text-on-surface-variant">Paystack billing</span>
                  </div>
                </label>

                <label className="flex items-center gap-sm cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={eventShowImages}
                    onChange={(e) => setEventShowImages(e.target.checked)}
                    className="w-5 h-5 rounded border-surface-variant text-secondary focus:ring-secondary accent-secondary"
                  />
                  <div className="flex flex-col font-sans">
                    <span className="text-label-sm font-bold text-on-surface">Show Images</span>
                    <span className="text-[10px] text-on-surface-variant">Display dish photos</span>
                  </div>
                </label>
              </div>
              <div className="grid grid-cols-2 gap-md pt-sm">
                <label className="flex items-center gap-sm cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={eventUseFrostedGlass}
                    onChange={(e) => setEventUseFrostedGlass(e.target.checked)}
                    className="w-5 h-5 rounded border-surface-variant text-secondary focus:ring-secondary accent-secondary"
                  />
                  <div className="flex flex-col font-sans">
                    <span className="text-label-sm font-bold text-on-surface">Frosted Glass Theme</span>
                    <span className="text-[10px] text-on-surface-variant">Blurred background effect</span>
                  </div>
                </label>

                <label className="flex items-center gap-sm cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={eventShowDescriptions}
                    onChange={(e) => setEventShowDescriptions(e.target.checked)}
                    className="w-5 h-5 rounded border-surface-variant text-secondary focus:ring-secondary accent-secondary"
                  />
                  <div className="flex flex-col font-sans">
                    <span className="text-label-sm font-bold text-on-surface">Show Descriptions</span>
                    <span className="text-[10px] text-on-surface-variant">Display item descriptions</span>
                  </div>
                </label>
              </div>
              <div className="pt-sm flex gap-md">
                <button type="submit" className="flex-1 bg-secondary text-on-secondary py-3 rounded-lg font-bold hover:bg-secondary-fixed-dim active:scale-95 transition-all">
                  Create Event
                </button>
                <button type="button" onClick={() => setShowEventModal(false)} className="flex-1 bg-transparent border border-primary/10 text-primary py-3 rounded-lg font-bold">
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ══════════ CREATE/EDIT MENU ITEM MODAL ══════════ */}
      {showMenuModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-gutter scrim-blur">
          <div className="bg-surface-container-lowest w-full max-w-md rounded-xl p-xl shadow-lg border border-surface-variant/30 space-y-md max-h-[90vh] overflow-y-auto custom-scrollbar success-checkmark-animation">
            <div className="flex items-center justify-between">
              <h3 className="font-sans text-headline-sm font-bold text-on-surface">
                {editingMenuItem ? 'Edit Menu Item' : 'Add New Menu Item'}
              </h3>
              <button onClick={() => setShowMenuModal(false)} className="text-on-surface-variant hover:text-on-surface">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <form onSubmit={handleSaveMenuItem} className="space-y-md text-left">
              <div className="space-y-xs">
                <label className="font-sans text-label-sm text-on-surface-variant font-bold">Item Name</label>
                <input
                  type="text"
                  value={itemName}
                  onChange={(e) => setItemName(e.target.value)}
                  className="w-full bg-surface-container-low border-none rounded-lg p-md font-sans text-body-md focus:ring-1 focus:ring-secondary transition-all outline-none"
                  placeholder="e.g. Pan-Seared Ribeye"
                  required
                />
              </div>
              <div className="space-y-xs">
                <label className="font-sans text-label-sm text-on-surface-variant font-bold">Description</label>
                <textarea
                  value={itemDescription}
                  onChange={(e) => setItemDescription(e.target.value)}
                  className="w-full bg-surface-container-low border-none rounded-lg p-md font-sans text-body-md focus:ring-1 focus:ring-secondary transition-all outline-none"
                  placeholder="Detailed description of the dish..."
                  rows={3}
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-md">
                <div className="space-y-xs">
                  <label className="font-sans text-label-sm text-on-surface-variant font-bold">Price ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={itemPrice}
                    onChange={(e) => setItemPrice(e.target.value)}
                    className="w-full bg-surface-container-low border-none rounded-lg p-md font-sans text-body-md focus:ring-1 focus:ring-secondary transition-all outline-none"
                    placeholder="e.g. 28.50"
                    required
                  />
                </div>
                <div className="space-y-xs">
                  <label className="font-sans text-label-sm text-on-surface-variant font-bold">Category</label>
                  <select
                    value={itemCategory}
                    onChange={(e) => setItemCategory(e.target.value)}
                    className="w-full bg-surface-container-low border border-surface-variant rounded-lg p-md font-sans text-body-md text-on-surface outline-none"
                  >
                    <option value="Starters">Starters</option>
                    <option value="Mains">Mains</option>
                    <option value="Drinks">Drinks</option>
                    <option value="Desserts">Desserts</option>
                  </select>
                </div>
              </div>
              <div className="space-y-xs font-sans">
                <label className="text-label-sm text-on-surface-variant font-bold">Dish Image</label>
                <div className="flex gap-md items-center">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const formData = new FormData();
                      formData.append('file', file);
                      try {
                        const uploadRes = await fetch('/api/upload', {
                          method: 'POST',
                          body: formData
                        });
                        const data = await uploadRes.json();
                        if (uploadRes.ok) {
                          setItemImageUrl(data.url);
                        } else {
                          alert(data.error || 'Upload failed');
                        }
                      } catch (err) {
                        console.error(err);
                        alert('Error uploading file');
                      }
                    }}
                    className="hidden"
                    id="menu-item-image-file"
                  />
                  <label
                    htmlFor="menu-item-image-file"
                    className="bg-surface-container-low border border-surface-variant rounded-lg px-md py-sm text-xs font-bold text-primary cursor-pointer hover:bg-surface-container active:scale-95 transition-all select-none"
                  >
                    Choose Image File
                  </label>
                  {itemImageUrl && (
                    <span className="text-[11px] text-on-surface-variant truncate max-w-[200px]">
                      Selected: {itemImageUrl.split('/').pop()}
                    </span>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-md">
                <button
                  type="button"
                  onClick={() => setItemAvailable(!itemAvailable)}
                  className={`w-10 h-5 rounded-full p-0.5 transition-colors duration-200 focus:outline-none ${itemAvailable ? 'bg-secondary' : 'bg-surface-dim'}`}
                >
                  <div className={`w-4 h-4 rounded-full bg-white shadow-sm transform transition-transform duration-200 ${itemAvailable ? 'translate-x-5' : 'translate-x-0'}`} />
                </button>
                <span className="font-sans text-label-sm font-bold text-on-surface-variant">Available in catalog</span>
              </div>
              <div className="pt-sm flex gap-md">
                <button type="submit" className="flex-1 bg-secondary text-on-secondary py-3 rounded-lg font-bold hover:bg-secondary-fixed-dim active:scale-95 transition-all">
                  Save Item
                </button>
                <button type="button" onClick={() => setShowMenuModal(false)} className="flex-1 bg-transparent border border-primary/10 text-primary py-3 rounded-lg font-bold">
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
