'use client';
import { useEffect, useState } from 'react';

/** Where to go after login: only this site's admin pages, or the LMS hand-over. */
function nextPage() {
  const next = new URLSearchParams(window.location.search).get('next') ?? '';
  return /^\/(admin(\/|\?|$)|api\/admin\/lms-sso\?)/.test(next) && !next.startsWith('/admin/login') ? next : '/admin';
}

export default function AdminLogin() {
  const [team, setTeam] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [show, setShow] = useState(false);

  // Team members get their own form again on the next visit (or from /admin/login?team=1).
  useEffect(() => {
    let wasTeam = new URLSearchParams(window.location.search).has('team');
    try { wasTeam ||= localStorage.getItem('admin_login_as') === 'team'; } catch { /* ignore */ }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the browser's memory is only readable after load
    if (wasTeam) setTeam(true);
  }, []);
  function switchTo(next: boolean) {
    setTeam(next); setError(''); setPassword('');
    try { if (next) localStorage.setItem('admin_login_as', 'team'); else localStorage.removeItem('admin_login_as'); } catch { /* ignore */ }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');
    let res: Response;
    try {
      res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(team ? { username, password } : { password }),
      });
    } catch {
      setError('Could not reach the server. Check your internet and try again.');
      setLoading(false);
      return;
    }
    if (res.ok) {
      // Persist token in localStorage so adminFetch() can include it as
      // X-Admin-Token header — works even when Netlify doesn't forward cookies.
      try {
        const body = await res.json().catch(() => ({}));
        if (body.token) localStorage.setItem('admin_token', body.token);
        if (team) localStorage.setItem('admin_login_as', 'team');
      } catch { /* ignore */ }
      // A full load, so nothing remembered from before the login is shown.
      window.location.assign(nextPage());
      return;
    }
    const reason = team ? (await res.json().catch(() => ({}))).error : '';
    setError(reason ? reason : res.status === 401 ? 'This password is not correct. Capital and small letters matter.' : `The server had a problem (error ${res.status}). Please try again in a minute.`);
    setLoading(false);
  }

  return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: 'linear-gradient(180deg, #E7EEFF 0%, #F7F9FB 60%)' }}>
      <div className="w-full max-w-sm">
        <div className="bg-white rounded-2xl p-8 border border-[#E5E9F2]" style={{ boxShadow: '0 10px 30px rgba(16,67,233,0.12)' }}>
          <div className="text-center mb-8">
            <img src="/logo.png" alt="CLATians" className="h-12 mx-auto mb-4 object-contain" />
            <h1 className="text-2xl font-bold" style={{ color: '#1043E9' }}>{team ? 'Team Login' : 'Admin Panel'}</h1>
            <p className="text-gray-500 text-sm mt-1">{team ? 'Use the email and password your admin gave you' : 'Enter your password to continue'}</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {team && (
              <label className="block">
                <span className="block text-sm font-semibold text-gray-700 mb-1.5">Email or login ID</span>
                <input value={username} onChange={(e) => setUsername(e.target.value)} required autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false}
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:border-transparent" style={{ '--tw-ring-color': '#0056D2' } as React.CSSProperties} />
              </label>
            )}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Password</label>
              <div className="relative">
              <input
                type={show ? 'text' : 'password'}
                autoComplete="current-password"
                autoCapitalize="none"
                autoCorrect="off"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={team ? 'Your password' : 'Enter admin password'}
                required
                className="w-full pl-4 pr-16 py-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:border-transparent"
                style={{ '--tw-ring-color': '#0056D2' } as React.CSSProperties}
                onFocus={(e) => { e.target.style.borderColor = '#0056D2'; e.target.style.boxShadow = '0 0 0 3px rgba(0,86,210,0.15)'; }}
                onBlur={(e) => { e.target.style.borderColor = '#E5E7EB'; e.target.style.boxShadow = 'none'; }}
              />
              <button type="button" onClick={() => setShow(!show)} className="absolute inset-y-0 right-0 px-4 text-xs font-semibold text-[#0056D2]">{show ? 'Hide' : 'Show'}</button>
              </div>
            </div>

            {error && (
              <div className="bg-red-50 text-red-600 text-sm px-4 py-3 rounded-xl border border-red-100">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl font-bold text-white text-sm transition-opacity disabled:opacity-60"
              style={{ background: '#0056D2' }}
            >
              {loading ? 'Signing in...' : 'Sign In →'}
            </button>
          </form>

          <button type="button" onClick={() => switchTo(!team)} className="block mx-auto mt-5 text-sm font-semibold text-[#0056D2] hover:underline">
            {team ? 'Log in as main admin' : 'Team member? Log in with your email'}
          </button>
          <p className="text-center text-xs text-gray-400 mt-6">
            CLATians Admin — Secure Access Only
          </p>
        </div>
      </div>
    </div>
  );
}
