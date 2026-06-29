'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';

interface IEvent {
  _id: string;
  name: string;
  date: string;
  isActive: boolean;
}

export default function Home() {
  const [events, setEvents] = useState<IEvent[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchEvents() {
      try {
        const res = await fetch('/api/events');
        const data = await res.json();
        if (Array.isArray(data)) {
          setEvents(data);
        }
      } catch (err) {
        console.error('Failed to load events:', err);
      } finally {
        setLoading(false);
      }
    }
    fetchEvents();
  }, []);

  return (
    <div className="flex flex-col min-h-screen">
      {/* TopAppBar */}
      <header className="fixed top-0 w-full z-50 flex justify-between items-center px-container-margin h-20 bg-primary shadow-sm">
        <div className="flex items-center gap-sm">
          <img src="/genesis-logo1.png" alt="Genesis Logo" className="h-10 w-auto object-contain" />
        </div>
        <div className="hidden md:flex gap-xl">
          <Link
            className="font-sans text-label-md text-secondary-fixed font-bold border-b-2 border-secondary-fixed transition-colors duration-200"
            href="/"
          >
            Home
          </Link>
          <a
            className="font-sans text-label-md text-on-primary/80 hover:text-secondary-fixed transition-colors duration-200"
            href="https://genesisrestaurant.com.ng/restaurants"
            target="_blank"
            rel="noopener noreferrer"
          >
            Locations
          </a>
          <Link
            className="font-sans text-label-md text-on-primary/80 hover:text-secondary-fixed transition-colors duration-200"
            href="/kitchen"
          >
            Kitchen Queue
          </Link>
          <Link
            className="font-sans text-label-md text-on-primary/80 hover:text-secondary-fixed transition-colors duration-200"
            href="/admin"
          >
            Admin Panel
          </Link>
        </div>
        <div>
          <a
            href="https://genesisrestaurant.com.ng/restaurants"
            target="_blank"
            rel="noopener noreferrer"
            className="bg-secondary text-on-secondary hover:bg-secondary-fixed-dim active:scale-95 transition-all px-4 py-2 rounded-lg font-sans text-xs font-bold shadow-sm flex items-center gap-1.5"
          >
            <span className="material-symbols-outlined text-[15px]">location_on</span>
            <span className="hidden sm:inline">See Our Locations</span>
            <span className="sm:hidden">Locations</span>
          </a>
        </div>
      </header>

      <main className="pt-20 pb-24 md:pb-12 flex-grow">
        {/* Hero Section */}
        <section className="relative w-full h-[450px] overflow-hidden">
          <div
            className="absolute inset-0 w-full h-full bg-cover bg-center"
            style={{
              backgroundImage:
                "url('https://images.unsplash.com/photo-1555244162-803834f70033?q=80&w=2070&auto=format&fit=crop')",
            }}
          ></div>
          <div className="absolute inset-0 hero-gradient"></div>
          <div className="relative h-full flex flex-col justify-end px-container-margin pb-xl max-w-5xl mx-auto z-10">
            <div className="flex items-center gap-md mb-md">
              <img src="/genesis-logo1.png" alt="Genesis Logo" className="h-28 w-auto object-contain" />
            </div>
            <div className="space-y-sm">
              <p className="font-sans text-label-sm text-secondary-fixed uppercase tracking-widest font-bold">
                Premium Catering Selection
              </p>
              <h1 className="font-sans text-[36px] md:text-[48px] leading-tight text-on-primary font-extrabold tracking-tight">
                Welcome to Genesis Eats
              </h1>
              <h2 className="font-sans text-headline-md text-on-primary/95 font-medium">
                Select an active event to browse the digital menu
              </h2>
            </div>
          </div>
        </section>

        {/* Active Events Catalog */}
        <section className="px-container-margin py-xl max-w-5xl mx-auto">
          <div className="mb-lg">
            <h3 className="font-sans text-headline-md text-primary font-bold">
              Active Events
            </h3>
            <p className="font-sans text-body-md text-on-surface-variant">
              Choose your event below to start or join a table cart.
            </p>
          </div>

          {loading ? (
            <div className="py-xl text-center">
              <div className="inline-block w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
              <p className="mt-md text-on-surface-variant font-medium">Loading events...</p>
            </div>
          ) : events.length === 0 ? (
            <div className="bg-surface-container-lowest p-xl rounded-xl ambient-shadow text-center border border-surface-variant/30">
              <span className="material-symbols-outlined text-[64px] text-primary mb-md">
                event_busy
              </span>
              <h4 className="text-headline-sm font-bold mb-xs">No Active Events</h4>
              <p className="text-on-surface-variant max-w-md mx-auto">
                There are currently no active events. Please contact the administrator or check back later.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-lg">
              {events.map((event) => (
                <div
                  key={event._id}
                  className="bg-surface-container-lowest rounded-xl ambient-shadow p-lg border border-surface-variant/50 flex flex-col justify-between hover:scale-[1.01] transition-transform duration-200"
                >
                  <div className="space-y-sm mb-lg">
                    <span className="text-primary font-sans text-label-sm uppercase tracking-wider font-bold">
                      Catering Active
                    </span>
                    <h4 className="font-sans text-headline-sm text-on-surface font-bold">
                      {event.name}
                    </h4>
                    <div className="flex items-center gap-sm text-on-surface-variant text-body-md">
                      <span className="material-symbols-outlined text-secondary">
                        calendar_month
                      </span>
                      <span>
                        {new Date(event.date).toLocaleDateString(undefined, {
                          weekday: 'long',
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric',
                        })}
                      </span>
                    </div>
                  </div>
                  <Link
                    href={`/event/${event._id}`}
                    className="bg-secondary text-on-secondary hover:bg-secondary-fixed-dim hover:text-on-secondary-fixed font-sans text-label-md uppercase tracking-wider font-bold py-md px-lg rounded-lg text-center shadow-sm transition-all active:scale-[0.98] flex items-center justify-center gap-sm"
                  >
                    Enter Event
                    <span className="material-symbols-outlined text-[18px]">
                      arrow_forward
                    </span>
                  </Link>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Bento Grid: Featured Event Details */}
        <section className="px-container-margin py-lg max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-12 gap-md">
          {/* Large Focus Card */}
          <div className="md:col-span-8 bg-surface-container-lowest rounded-xl ambient-shadow p-lg border border-surface-variant/50">
            <div className="flex flex-col md:flex-row gap-lg">
              <div className="md:w-1/3 h-48 md:h-auto rounded-lg overflow-hidden shrink-0">
                <img
                  className="w-full h-full object-cover"
                  alt="Professional executive chef plating gourmet meal"
                  src="https://images.unsplash.com/photo-1577219491135-ce391730fb2c?q=80&w=677&auto=format&fit=crop"
                />
              </div>
              <div className="flex flex-col justify-center">
                <span className="text-primary font-sans text-label-sm uppercase tracking-wider font-bold mb-xs">
                  Featured Services
                </span>
                <h3 className="font-sans text-headline-sm font-bold mb-sm">
                  Exclusive Chef's Table
                </h3>
                <p className="font-sans text-body-md text-on-surface-variant">
                  Experience a bespoke culinary journey curated by our Executive Chef. Perfect for high-stakes corporate dining and intimate board meetings where precision meets passion.
                </p>
                <div className="flex gap-sm mt-md">
                  <span className="bg-surface-container text-on-surface-variant px-sm py-xs rounded-full font-sans text-label-sm">
                    Wine Pairing
                  </span>
                  <span className="bg-surface-container text-on-surface-variant px-sm py-xs rounded-full font-sans text-label-sm">
                    Private Waitstaff
                  </span>
                </div>
              </div>
            </div>
          </div>
          {/* Small Interactive Card */}
          <div className="md:col-span-4 bg-surface-container-lowest rounded-xl ambient-shadow p-lg border border-primary/10 flex flex-col justify-between">
            <div>
              <span
                className="material-symbols-outlined text-primary text-[40px] mb-sm"
                style={{ fontVariationSettings: "'FILL' 1" }}
              >
                calendar_month
              </span>
              <h3 className="font-sans text-headline-sm font-bold">Event Logistics</h3>
              <p className="font-sans text-body-md text-on-surface-variant mt-sm">
                Your event details and orders are synchronized with our kitchen in real-time.
              </p>
            </div>
            <div className="mt-lg pt-md border-t border-surface-variant">
              <div className="flex items-center gap-sm">
                <span className="material-symbols-outlined text-secondary">
                  location_on
                </span>
                <span className="font-sans text-label-md text-on-surface font-semibold">
                  Grand Ballroom, Level 4
                </span>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* BottomNavBar (Mobile Only) */}
      <nav className="md:hidden fixed bottom-0 w-full z-50 flex justify-around items-center px-4 py-2 bg-surface shadow-[0_-4px_16px_0_rgba(46,49,50,0.08)] rounded-t-xl">
        <Link
          href="/"
          className="flex flex-col items-center justify-center bg-secondary-container text-on-secondary-container rounded-full px-4 py-1 active:scale-90 duration-200"
        >
          <span className="material-symbols-outlined">restaurant_menu</span>
          <span className="font-sans text-label-sm">Events</span>
        </Link>
        <Link
          href="/kitchen"
          className="flex flex-col items-center justify-center text-on-surface-variant p-2 hover:bg-surface-container-high rounded-lg"
        >
          <span className="material-symbols-outlined">receipt_long</span>
          <span className="font-sans text-label-sm">Kitchen</span>
        </Link>
        <Link
          href="/admin"
          className="flex flex-col items-center justify-center text-on-surface-variant p-2 hover:bg-surface-container-high rounded-lg"
        >
          <span className="material-symbols-outlined">admin_panel_settings</span>
          <span className="font-sans text-label-sm">Admin</span>
        </Link>
      </nav>
    </div>
  );
}
