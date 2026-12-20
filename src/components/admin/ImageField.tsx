'use client';
import { useRef, useState } from 'react';
import { adminFetch } from '@/lib/adminFetch';

/** Image URL input with upload button and live preview. Uploads go to the Media library. */
export default function ImageField({
  value,
  onChange,
  aspect = 'aspect-[16/6]',
}: {
  value: string;
  onChange: (url: string) => void;
  aspect?: string;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  async function upload(file: File) {
    setUploading(true);
    setError('');
    try {
      const form = new FormData();
      form.append('file', file);
      const res = await adminFetch('/api/admin/media', { method: 'POST', body: form });
      const body = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
      if (!res.ok || !body.url) throw new Error(body.error || 'Upload failed');
      onChange(body.url);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Upload failed');
    }
    setUploading(false);
  }

  return (
    <div className="space-y-2">
      <div className={`relative w-full ${aspect} rounded-xl overflow-hidden border border-[#E5E9F2] bg-[#F7F9FB] flex items-center justify-center`}>
        {value ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={value} alt="" className="w-full h-full object-cover" />
        ) : (
          <span className="text-xs text-[#7A8B94]">No image yet</span>
        )}
      </div>
      <div className="flex gap-2">
        <input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Paste image link, or upload →"
          className="flex-1 min-w-0 px-3 py-2 border border-[#E5E9F2] rounded-xl text-sm focus:outline-none focus:border-[#0056D2]"
        />
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={uploading}
          className="px-4 py-2 rounded-xl text-sm font-semibold text-[#0056D2] bg-[#E7EEFF] hover:bg-[#DCE6FF] disabled:opacity-60 whitespace-nowrap"
        >
          {uploading ? 'Uploading…' : '⬆ Upload'}
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) upload(f);
            e.target.value = '';
          }}
        />
      </div>
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}
