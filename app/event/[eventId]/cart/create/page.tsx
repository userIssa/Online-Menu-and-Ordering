'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { QRCodeSVG } from 'qrcode.react';

export default function CreateCart() {
  const params = useParams();
  const router = useRouter();
  const eventId = params.eventId as string;

  const [name, setName] = useState('');
  const [tableLocation, setTableLocation] = useState('');
  const [loading, setLoading] = useState(false);
  const [cartCode, setCartCode] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);

  const getOrCreateSessionId = () => {
    let sess = localStorage.getItem('genesis_session_id');
    if (!sess) {
      sess = `sess-${Date.now()}-${Math.random().toString(36).substring(2, 11)}`;
      localStorage.setItem('genesis_session_id', sess);
    }
    return sess;
  };

  const handleCreateCart = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !tableLocation) {
      alert('Please fill in all fields');
      return;
    }

    setLoading(true);
    try {
      const sessionId = getOrCreateSessionId();

      const res = await fetch('/api/cart/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, tableLocation, eventId, sessionId }),
      });

      const data = await res.json();

      if (res.ok) {
        setCartCode(data.joinCode);
        localStorage.setItem(
          'genesis_active_cart',
          JSON.stringify({
            joinCode: data.joinCode,
            tableLocation: data.tableLocation,
            name,
            sessionId,
            eventId,
          })
        );
      } else {
        alert(data.error || 'Failed to create cart');
      }
    } catch (err) {
      console.error(err);
      alert('Error creating cart');
    } finally {
      setLoading(false);
    }
  };

  const joinUrl =
    typeof window !== 'undefined' && cartCode
      ? `${window.location.origin}/event/${eventId}/cart/join?code=${cartCode}`
      : '';

  const copyCode = () => {
    if (cartCode) {
      navigator.clipboard.writeText(cartCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const copyLink = () => {
    if (joinUrl) {
      navigator.clipboard.writeText(joinUrl);
      setLinkCopied(true);
      setTimeout(() => setLinkCopied(false), 2500);
    }
  };

  return (
    <div className="flex flex-col min-h-screen">
      {/* Top Navigation Bar */}
      <header className="fixed top-0 w-full z-50 flex justify-between items-center px-container-margin h-20 bg-primary shadow-sm text-on-primary">
        <div className="flex items-center gap-3">
          <Link href={`/event/${eventId}`} className="active:scale-95 duration-100 flex items-center">
            <span className="material-symbols-outlined text-[28px] mr-2">arrow_back</span>
          </Link>
          <img src="/genesis-logo1.png" alt="Genesis Logo" className="h-9 w-auto object-contain" />
        </div>
        <div className="w-10"></div>
      </header>

      <main className="pt-28 pb-32 px-container-margin max-w-xl mx-auto min-h-screen w-full flex flex-col justify-center">
        {!cartCode ? (
          /* Create Cart Form */
          <section className="space-y-xl">
            <div className="space-y-base">
              <h2 className="font-sans text-display-lg-mobile text-on-surface font-extrabold tracking-tight">
                Start a New Cart
              </h2>
              <p className="font-sans text-body-md text-on-surface-variant">
                Gather your group and order together. We'll synchronize your items for a perfect dining experience.
              </p>
            </div>

            <div className="w-full h-48 rounded-xl overflow-hidden premium-shadow">
              <div
                className="w-full h-full bg-cover bg-center"
                style={{
                  backgroundImage:
                    "url('https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?q=80&w=2070&auto=format&fit=crop')",
                }}
              ></div>
            </div>

            <form onSubmit={handleCreateCart} className="bg-surface-container-lowest p-lg rounded-xl premium-shadow space-y-md border border-surface-variant/30">
              <div className="space-y-xs">
                <label className="font-sans text-label-sm text-on-surface-variant ml-1 font-bold">
                  Your Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-surface-container-low border-none rounded-lg p-md font-sans text-body-md text-on-surface focus:ring-1 focus:ring-secondary transition-all outline-none"
                  placeholder="E.g. James Peterson"
                  required
                  disabled={loading}
                />
              </div>
              <div className="space-y-xs">
                <label className="font-sans text-label-sm text-on-surface-variant ml-1 font-bold">
                  Table / Delivery Location
                </label>
                <input
                  type="text"
                  value={tableLocation}
                  onChange={(e) => setTableLocation(e.target.value)}
                  className="w-full bg-surface-container-low border-none rounded-lg p-md font-sans text-body-md text-on-surface focus:ring-1 focus:ring-secondary transition-all outline-none"
                  placeholder="E.g. Terrace Table 4"
                  required
                  disabled={loading}
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-secondary hover:bg-secondary-fixed-dim text-on-secondary hover:text-on-secondary-fixed font-sans text-headline-sm font-bold py-4 rounded-xl transition-all active:scale-[0.98] mt-lg premium-shadow flex items-center justify-center"
              >
                {loading ? (
                  <div className="w-6 h-6 border-2 border-on-secondary border-t-transparent rounded-full animate-spin"></div>
                ) : (
                  'Create Cart'
                )}
              </button>
            </form>
          </section>
        ) : (
          /* Success State */
          <section className="space-y-xl py-lg success-checkmark-animation">
            <div className="flex flex-col items-center text-center space-y-md">
              <div className="w-20 h-20 bg-secondary-container rounded-full flex items-center justify-center mb-4">
                <span
                  className="material-symbols-outlined text-on-secondary-container text-4xl"
                  style={{ fontVariationSettings: "'FILL' 1" }}
                >
                  check_circle
                </span>
              </div>
              <h2 className="font-sans text-headline-md text-on-surface font-bold">
                Your Cart is Ready!
              </h2>
              <p className="font-sans text-body-md text-on-surface-variant">
                Share the code or QR below so your group can join.
              </p>
            </div>

            {/* Join Code + QR Card */}
            <div className="bg-surface-container-lowest p-lg rounded-xl premium-shadow border-2 border-dashed border-secondary space-y-lg">
              {/* Code */}
              <div className="text-center space-y-xs">
                <span className="font-sans text-label-sm text-on-surface-variant uppercase tracking-widest font-bold">
                  Join Code
                </span>
                <div className="text-4xl font-extrabold text-primary tracking-widest py-2">
                  {cartCode}
                </div>
              </div>

              {/* QR Code */}
              <div className="flex justify-center">
                <div className="bg-white p-3 rounded-xl shadow-sm">
                  <QRCodeSVG
                    value={joinUrl}
                    size={160}
                    bgColor="#ffffff"
                    fgColor="#930011"
                    level="M"
                    includeMargin={false}
                  />
                </div>
              </div>
              <p className="text-center font-sans text-xs text-on-surface-variant">
                Scan to join this cart instantly
              </p>

              {/* Action Buttons */}
              <div className="flex gap-md">
                <button
                  onClick={copyCode}
                  className="flex-1 flex items-center justify-center gap-2 border-2 border-primary text-primary font-sans text-label-md font-bold py-3 rounded-lg hover:bg-primary-fixed/20 active:scale-95 transition-all"
                >
                  <span className="material-symbols-outlined text-md">
                    {copied ? 'check' : 'content_copy'}
                  </span>
                  {copied ? 'Copied!' : 'Copy Code'}
                </button>
                <button
                  onClick={copyLink}
                  className="flex-1 flex items-center justify-center gap-2 border-2 border-primary text-primary font-sans text-label-md font-bold py-3 rounded-lg hover:bg-primary-fixed/20 active:scale-95 transition-all"
                >
                  <span className="material-symbols-outlined text-md">
                    {linkCopied ? 'check' : 'share'}
                  </span>
                  {linkCopied ? 'Copied!' : 'Copy Link'}
                </button>
              </div>
            </div>

            <Link
              href={`/event/${eventId}`}
              className="w-full bg-primary text-on-primary font-sans text-headline-sm font-bold py-4 rounded-xl transition-all active:scale-[0.98] shadow-md flex items-center justify-center uppercase tracking-wider"
            >
              Browse Menu
            </Link>
          </section>
        )}
      </main>
    </div>
  );
}
