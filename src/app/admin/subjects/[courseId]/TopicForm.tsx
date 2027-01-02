'use client';
import { useState } from 'react';
import { btnPrimary, inputCls, labelCls } from '@/components/admin/AdminUI';
import Modal from '@/components/admin/Modal';
import { adminApi } from '@/lib/adminApi';
import type { CourseData } from '@/lib/syllabus';

export type TopicDraft = { id: string; chapterId: string; title: string; body: string; videoUrl: string; notesUrl: string; durationMin: number; isFree: boolean; notesDownload: boolean; testId: string };
export const newTopic = (chapterId: string): TopicDraft => ({ id: '', chapterId, title: '', body: '', videoUrl: '', notesUrl: '', durationMin: 0, isFree: false, notesDownload: false, testId: '' });

export default function TopicForm({ d, set, tests, busy, err, onSave }: { d: TopicDraft; set: React.Dispatch<React.SetStateAction<TopicDraft | null>>; tests: CourseData['tests']; busy: boolean; err: string; onSave: () => void }) {
  const [file, setFile] = useState('');
  const [uploading, setUploading] = useState(false);
  const put = (patch: Partial<TopicDraft>) => set((p) => p && { ...p, ...patch });

  /** The file goes straight from the browser to the app's storage. */
  async function upload(f: File | undefined) {
    if (!f) return;
    setUploading(true); setFile(`Uploading ${f.name}…`);
    try {
      const t = await adminApi<{ uploadUrl: string; publicUrl: string }>('/api/admin/syllabus', 'POST', { upload: { name: f.name, size: f.size } });
      const res = await fetch(t.uploadUrl, { method: 'PUT', headers: { 'content-type': f.type || 'application/octet-stream' }, body: f });
      if (!res.ok) throw new Error('The file could not be uploaded. Please try again.');
      put({ notesUrl: t.publicUrl }); setFile(`${f.name} is uploaded. Save the topic to keep it.`);
    } catch (e) { setFile((e as Error).message); } finally { setUploading(false); }
  }

  return (
    <Modal wide title={d.id ? 'Edit topic' : 'Add topic'} onClose={() => set(null)} footer={<button className={btnPrimary} disabled={busy || uploading || !d.title.trim()} onClick={onSave}>{busy ? 'Saving…' : uploading ? 'Uploading…' : 'Save topic'}</button>}>
      {err && <p role="alert" className="mb-3 text-sm text-red-600">{err}</p>}
      <div className="grid sm:grid-cols-2 gap-3">
        <label className="sm:col-span-2"><span className={labelCls}>Topic name *</span><input className={inputCls} placeholder="Negligence" value={d.title} onChange={(e) => put({ title: e.target.value })} /></label>
        <label><span className={labelCls}>Video link (YouTube or MP4)</span><input className={inputCls} placeholder="https://youtu.be/…" value={d.videoUrl} onChange={(e) => put({ videoUrl: e.target.value })} /></label>
        <label><span className={labelCls}>Video length (minutes)</span><input type="number" min={0} className={inputCls} value={d.durationMin || ''} onChange={(e) => put({ durationMin: Number(e.target.value) })} /></label>
        <label><span className={labelCls}>Notes file: paste a link</span><input className={inputCls} placeholder="https://…/notes.pdf" value={d.notesUrl} onChange={(e) => put({ notesUrl: e.target.value })} /></label>
        <label><span className={labelCls}>or upload a file (up to 50 MB)</span><input type="file" accept=".pdf,.doc,.docx,.ppt,.pptx,.png,.jpg,.jpeg,.webp" disabled={uploading} className="block w-full text-sm text-gray-600 py-1 file:mr-3 file:rounded-lg file:border-0 file:bg-[#E7EEFF] file:px-3 file:py-2 file:text-sm file:font-semibold file:text-[#0056D2]" onChange={(e) => upload(e.target.files?.[0])} />{file && <span role="status" className="block text-xs text-gray-600">{file}</span>}</label>
        <label className="sm:col-span-2"><span className={labelCls}>Written notes (shown in the app)</span><textarea rows={6} className={inputCls} placeholder="Key points, definitions, examples…" value={d.body} onChange={(e) => put({ body: e.target.value })} /><span className="text-xs text-gray-500">**bold**, # heading and - list work here.</span></label>
        <label><span className={labelCls}>Add a topic test</span><select className={inputCls} value={d.testId} onChange={(e) => put({ testId: e.target.value })}><option value="">No new test</option>{tests.map((t) => <option key={t.id} value={t.id}>{t.title} ({t.qcount} questions{t.status === 'published' ? '' : ', draft'})</option>)}</select></label>
        <div className="space-y-2 sm:pt-5 text-sm text-gray-700">
          <label className="flex items-center gap-2"><input type="checkbox" checked={d.isFree} onChange={(e) => put({ isFree: e.target.checked })} /> Free preview for everyone</label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={d.notesDownload} onChange={(e) => put({ notesDownload: e.target.checked })} /> Students may download the notes file</label>
        </div>
      </div>
    </Modal>
  );
}
