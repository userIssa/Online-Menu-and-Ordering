'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function AdminLogin() {
  const router = useRouter();
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });
      const data = await res.json();

      if (res.ok && data.success) {
        router.push('/admin');
      } else {
        alert(data.error || 'Invalid credentials');
      }
    } catch (err) {
      console.error(err);
      alert('Login error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-background text-on-surface font-sans p-gutter">
      <div className="bg-surface-container-lowest w-full max-w-md rounded-xl p-xl shadow-lg border border-surface-variant/30 space-y-lg text-center">
        <div className="space-y-sm">
          <span className="material-symbols-outlined text-[64px] text-primary">
            admin_panel_settings
          </span>
          <h2 className="font-sans text-display-lg-mobile font-extrabold text-on-surface">
            Admin Dashboard
          </h2>
          <p className="font-sans text-body-md text-on-surface-variant">
            Enter administrator password to manage events and catalogs.
          </p>
        </div>

        <form onSubmit={handleLogin} className="space-y-md text-left">
          <div className="space-y-xs">
            <label className="font-sans text-label-sm text-on-surface-variant font-bold ml-1">
              Username
            </label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full bg-surface-container-low border-none rounded-lg p-md font-sans text-body-md text-on-surface focus:ring-1 focus:ring-secondary transition-all outline-none"
              placeholder="admin"
              required
              disabled={loading}
            />
          </div>
          <div className="space-y-xs">
            <label className="font-sans text-label-sm text-on-surface-variant font-bold ml-1">
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-surface-container-low border-none rounded-lg p-md font-sans text-body-md text-on-surface focus:ring-1 focus:ring-secondary transition-all outline-none"
              placeholder="Enter admin password"
              required
              disabled={loading}
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-secondary hover:bg-secondary-fixed-dim text-on-secondary hover:text-on-secondary-fixed font-sans text-headline-sm font-bold py-3.5 rounded-xl shadow-sm transition-all active:scale-95 duration-100 flex items-center justify-center"
          >
            {loading ? (
              <div className="w-5 h-5 border-2 border-on-secondary border-t-transparent rounded-full animate-spin"></div>
            ) : (
              'Sign In'
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
