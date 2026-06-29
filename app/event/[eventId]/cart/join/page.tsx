'use client';

import { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useParams, useRouter, useSearchParams } from 'next/navigation';

function JoinCartForm() {
  const params = useParams();
  const searchParams = useSearchParams();
  const router = useRouter();
  const eventId = params.eventId as string;

  const [joinCode, setJoinCode] = useState('');
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);

  // Pre-fill code if present in search params
  useEffect(() => {
    const codeParam = searchParams.get('code');
    if (codeParam) {
      setJoinCode(codeParam.toUpperCase());
    }
  }, [searchParams]);

  // Helper to get or create guest session ID
  const getOrCreateSessionId = () => {
    let sess = localStorage.getItem('genesis_session_id');
    if (!sess) {
      sess = `sess-${Date.now()}-${Math.random().toString(36).substring(2, 11)}`;
      localStorage.setItem('genesis_session_id', sess);
    }
    return sess;
  };

  const handleJoinCart = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!joinCode || !name) {
      alert('Please fill in all fields');
      return;
    }

    setLoading(true);
    try {
      const sessionId = getOrCreateSessionId();

      const res = await fetch('/api/cart/join', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          joinCode: joinCode.toUpperCase(),
          name,
          sessionId,
        }),
      });

      const data = await res.json();

      if (res.ok) {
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
        router.push(`/event/${eventId}`);
      } else {
        alert(data.error || 'Failed to join cart');
      }
    } catch (err) {
      console.error(err);
      alert('Error joining cart');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-surface-container-lowest w-full max-w-md rounded-xl shadow-[0_16px_32px_rgba(46,49,50,0.12)] p-xl flex flex-col gap-xl border border-surface-variant/30">
      {/* Header */}
      <div className="flex flex-col gap-xs text-center">
        <div className="mx-auto w-16 h-16 bg-secondary-fixed/30 rounded-full flex items-center justify-center mb-base">
          <span
            className="material-symbols-outlined text-secondary text-4xl"
            style={{ fontVariationSettings: "'FILL' 1" }}
          >
            group_add
          </span>
        </div>
        <h2 className="font-sans text-headline-md text-on-surface font-bold">Join a Cart</h2>
        <p className="font-sans text-body-md text-on-surface-variant px-md">
          Collaborate with your table or group by entering a shared cart code.
        </p>
      </div>

      {/* Form Fields */}
      <form onSubmit={handleJoinCart} className="flex flex-col gap-lg">
        {/* Join Code Input */}
        <div className="flex flex-col gap-xs">
          <label className="font-sans text-label-md text-on-surface-variant ml-xs font-bold" htmlFor="join-code">
            Join Code
          </label>
          <div className="relative">
            <span className="material-symbols-outlined absolute left-md top-1/2 -translate-y-1/2 text-on-surface-variant/60">
              pin
            </span>
            <input
              id="join-code"
              type="text"
              maxLength={6}
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
              className="w-full bg-surface-container-low border-none rounded-lg py-md pl-12 pr-md font-sans text-headline-sm tracking-[0.25em] text-center placeholder:text-on-surface-variant/30 placeholder:tracking-normal placeholder:font-sans placeholder:font-normal input-focus-gold transition-all"
              placeholder="Enter 6-digit code"
              required
              disabled={loading}
            />
          </div>
        </div>

        {/* Name Input */}
        <div className="flex flex-col gap-xs">
          <label className="font-sans text-label-md text-on-surface-variant ml-xs font-bold" htmlFor="user-name">
            Your Name
          </label>
          <div className="relative">
            <span className="material-symbols-outlined absolute left-md top-1/2 -translate-y-1/2 text-on-surface-variant/60">
              badge
            </span>
            <input
              id="user-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full bg-surface-container-low border-none rounded-lg py-md pl-12 pr-md font-sans text-body-md text-on-surface placeholder:text-on-surface-variant/30 input-focus-gold transition-all"
              placeholder="e.g. Alex Henderson"
              required
              disabled={loading}
            />
          </div>
        </div>

        {/* Primary Action */}
        <button
          type="submit"
          disabled={loading}
          className="w-full bg-secondary hover:bg-secondary-fixed-dim text-on-secondary hover:text-on-secondary-fixed font-sans text-label-md font-bold py-md rounded-lg shadow-sm active:scale-95 duration-100 flex items-center justify-center gap-base"
        >
          <span className="uppercase tracking-wider">Join Cart</span>
          <span className="material-symbols-outlined text-md">arrow_forward</span>
        </button>

        {/* Secondary/Cancel Action */}
        <Link
          href={`/event/${eventId}`}
          className="w-full bg-transparent text-primary text-center font-sans text-label-md font-bold py-sm rounded-lg border-2 border-primary/10 hover:bg-primary-fixed/20 transition-colors duration-200 uppercase tracking-wider"
        >
          Cancel
        </Link>
      </form>

      {/* Decorative Visual Element */}
      <div className="flex items-center justify-center gap-sm pt-base opacity-20">
        <div className="h-[1px] flex-1 bg-outline"></div>
        <span className="material-symbols-outlined text-on-surface-variant">restaurant</span>
        <div className="h-[1px] flex-1 bg-outline"></div>
      </div>
    </div>
  );
}

export default function JoinCart() {
  const params = useParams();
  const eventId = params.eventId as string;

  return (
    <div className="bg-surface text-on-surface font-sans min-h-screen relative overflow-hidden flex flex-col justify-center items-center">
      {/* Background Content Canvas (Simulated Dashboard) */}
      <main className="absolute inset-0 p-container-margin md:p-xl flex flex-col gap-xl opacity-10 select-none pointer-events-none z-0">
        <header className="flex justify-between items-center">
          <div className="flex items-center gap-2">
            <img src="/genesis-logo1.png" alt="Genesis Logo" className="h-8 w-auto object-contain" />
          </div>
          <div className="w-12 h-12 rounded-full bg-surface-container-high flex items-center justify-center">
            <span className="material-symbols-outlined text-on-surface-variant">person</span>
          </div>
        </header>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-md">
          <div className="col-span-1 md:col-span-2 h-48 bg-surface-container-lowest rounded-xl shadow-sm border border-outline-variant/10 p-md">
            <div className="h-4 w-32 bg-surface-container-high rounded mb-4"></div>
            <div className="h-24 w-full bg-surface-container rounded-lg"></div>
          </div>
          <div className="h-48 bg-surface-container-lowest rounded-xl shadow-sm border border-outline-variant/10 p-md">
            <div className="h-4 w-24 bg-surface-container-high rounded mb-4"></div>
            <div className="grid grid-cols-2 gap-sm">
              <div className="h-16 bg-surface-container rounded"></div>
              <div className="h-16 bg-surface-container rounded"></div>
            </div>
          </div>
        </div>
      </main>

      <div className="z-10 w-full max-w-md px-gutter">
        <Suspense fallback={
          <div className="bg-surface-container-lowest w-full max-w-md rounded-xl p-xl text-center border border-surface-variant/30 shadow-md">
            <div className="inline-block w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
            <p className="mt-md text-on-surface-variant font-medium">Loading form...</p>
          </div>
        }>
          <JoinCartForm />
        </Suspense>
      </div>
    </div>
  );
}
