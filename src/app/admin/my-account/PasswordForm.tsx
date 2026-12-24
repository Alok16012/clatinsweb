'use client';
import { useState } from 'react';
import { btnPrimary, inputCls, labelCls } from '@/components/admin/AdminUI';
import { adminApi } from '@/lib/adminApi';

export default function PasswordForm() {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function save(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setMsg(null);
    try {
      const { token } = await adminApi<{ token: string }>('/api/admin/my-password', 'PUT', { current, next });
      try { localStorage.setItem('admin_token', token); } catch { /* ignore */ }
      setCurrent(''); setNext(''); setMsg({ ok: true, text: 'Password changed. Other devices are logged out.' });
    } catch (err) { setMsg({ ok: false, text: (err as Error).message }); } finally { setBusy(false); }
  }
  return (
    <form onSubmit={save} className="bg-white rounded-2xl border border-[#E5E9F2] p-5 space-y-3">
      <h2 className="font-bold text-[#07133B]">Change password</h2>
      <label className="block"><span className={labelCls}>Current password</span><input type="password" required autoComplete="current-password" className={inputCls} value={current} onChange={(e) => setCurrent(e.target.value)} /></label>
      <label className="block"><span className={labelCls}>New password (at least 8 characters)</span><input type="password" required minLength={8} autoComplete="new-password" className={inputCls} value={next} onChange={(e) => setNext(e.target.value)} /></label>
      <button className={btnPrimary} disabled={busy}>{busy ? 'Saving…' : 'Change password'}</button>
      {msg && <p role="status" className={`text-sm font-semibold ${msg.ok ? 'text-[#0F7A4E]' : 'text-red-600'}`}>{msg.text}</p>}
    </form>
  );
}
