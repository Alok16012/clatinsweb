'use client';
import { useState } from 'react';
import { waLink } from '@/lib/crm';

/** Opens WhatsApp with the message typed in. The person presses send themselves. */
export default function WhatsApp({ phone, text, label = 'WhatsApp' }: { phone: string; text: string | (() => string); label?: string }) {
  const [opened, setOpened] = useState(false);
  if (phone.replace(/\D/g, '').length < 10) return <span className="text-xs text-gray-400">No number</span>;
  return (
    <a href={waLink(phone, typeof text === 'string' ? text : '')} target="_blank" rel="noopener noreferrer" onClick={(e) => { if (typeof text === 'function') e.currentTarget.href = waLink(phone, text()); setOpened(true); }}
      className="inline-flex items-center justify-center px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap" style={opened ? { color: '#6B7280', background: '#F3F4F6' } : { color: '#0F7A4E', background: '#CAF4DE' }}>{opened ? 'Opened ✓' : label}</a>
  );
}
