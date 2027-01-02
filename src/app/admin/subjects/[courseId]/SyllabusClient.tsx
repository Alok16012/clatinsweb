'use client';
import { useState } from 'react';
import { Badge, btnGhost, btnPrimary, btnSecondary, inputCls, labelCls } from '@/components/admin/AdminUI';
import Modal from '@/components/admin/Modal';
import { adminApi } from '@/lib/adminApi';
import type { CourseData, Node, NodeKind, Topic } from '@/lib/syllabus';
import TopicForm, { newTopic, type TopicDraft } from './TopicForm';

const WORD: Record<NodeKind, string> = { module: 'subject', chapter: 'chapter', lesson: 'topic' };
const many = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
/** What the small window is for: a name to write, a subject or a test to choose. */
type Ask = { title: string; op: string; fields: Record<string, unknown>; kind: 'name' | 'subject' | 'test'; value: string };

export default function SyllabusClient({ initial }: { initial: CourseData }) {
  const [data, setData] = useState(initial);
  const [ask, setAsk] = useState<Ask | null>(null);
  const [topic, setTopic] = useState<TopicDraft | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const courseId = data.course.id;

  async function run(op: string, fields: Record<string, unknown>): Promise<void> {
    setBusy(true); setErr('');
    try { setData(await adminApi<CourseData>('/api/admin/syllabus', 'POST', { courseId, op, fields: { ...fields, courseId } })); setAsk(null); setTopic(null); }
    catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  }
  const openAsk = (a: Ask) => { setErr(''); setAsk(a); };
  const openTopic = (t: TopicDraft) => { setErr(''); setTopic(t); };
  const submitAsk = () => ask && run(ask.op, { ...ask.fields, [{ name: 'title', subject: 'subjectId', test: 'testId' }[ask.kind]]: ask.value });

  const controls = (kind: NodeKind, n: Node, i: number, count: number, inside = '') => (
    <span className="flex items-center whitespace-nowrap">
      <button className={btnGhost} disabled={busy || !i} style={{ opacity: i ? 1 : 0.3 }} aria-label={`Move ${n.title} up`} onClick={() => run('move', { kind, id: n.id, dir: 'up' })}>↑</button>
      <button className={btnGhost} disabled={busy || i === count - 1} style={{ opacity: i === count - 1 ? 0.3 : 1 }} aria-label={`Move ${n.title} down`} onClick={() => run('move', { kind, id: n.id, dir: 'down' })}>↓</button>
      {kind !== 'lesson' && <button className={btnGhost} aria-label={`Rename ${n.title}`} onClick={() => openAsk({ title: `Rename ${WORD[kind]}`, op: 'rename', fields: { kind, id: n.id }, kind: 'name', value: n.title })}>Rename</button>}
      <button className={`${btnGhost} !text-red-600`} disabled={busy} aria-label={`Delete ${n.title}`} onClick={() => confirm(`Delete "${n.title}"${inside ? ` with everything in it (${inside})` : ''}? This cannot be undone.`) && run('remove', { kind, id: n.id })}>Delete</button>
    </span>
  );
  const tests = (kind: 'chapter' | 'lesson', id: string) => (kind === 'chapter' ? data.chapterTests : data.topicTests).filter((t) => t.at === id).map((t) => (
    <span key={t.id} className="inline-flex items-center gap-1 rounded-full bg-[#E7EEFF] px-2 py-0.5 text-[11px] font-semibold text-[#0056D2]">📝 {t.title}
      <button aria-label={`Take ${t.title} off`} disabled={busy} className="hover:text-red-600" onClick={() => confirm(`Take "${t.title}" off this ${WORD[kind]}? The test itself is kept.`) && run('removeTest', { kind, id, testId: t.id })}>×</button></span>
  ));
  const edit = (t: Topic) => openTopic({ id: t.id, chapterId: t.chapter_id, title: t.title, body: t.body, videoUrl: t.video_url, notesUrl: t.notes_url, durationMin: t.duration_min, isFree: !!t.is_free, notesDownload: !!t.notes_download, testId: '' });

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <button className={btnPrimary} onClick={() => openAsk({ title: 'Add a subject to this course', op: 'addModule', fields: {}, kind: 'subject', value: '' })}>+ Add subject</button>
        {err && !ask && !topic && <p role="alert" className="text-sm text-red-600">{err}</p>}
      </div>
      {!data.modules.length && <p className="bg-white rounded-2xl border border-[#E5E9F2] px-5 py-10 text-center text-sm text-gray-500">Nothing here yet. Add a subject first, then its chapters and topics.</p>}
      <div className="space-y-4">{data.modules.map((m, mi) => { const chapters = data.chapters.filter((c) => c.module_id === m.id); return (
        <details key={m.id} open={data.modules.length === 1 || undefined} className="bg-white rounded-2xl border border-[#E5E9F2]">
          <summary className="px-5 py-3.5 cursor-pointer font-bold text-[#07133B]">{m.title} <span className="text-xs font-normal text-gray-600">· {many(chapters.length, 'chapter')}</span></summary>
          <div className="border-t border-[#E5E9F2] px-3 sm:px-5 py-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button className={btnSecondary} onClick={() => openAsk({ title: `New chapter in ${m.title}`, op: 'addChapter', fields: { moduleId: m.id }, kind: 'name', value: '' })}>+ Add chapter</button>
              {controls('module', m, mi, data.modules.length, many(chapters.length, 'chapter'))}
            </div>
            {chapters.map((c, ci) => { const topics = data.topics.filter((t) => t.chapter_id === c.id); return (
              <section key={c.id} className="rounded-xl border border-[#E5E9F2]">
                <div className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 bg-[#F7F9FB] rounded-t-xl">
                  <h3 className="text-sm font-semibold text-gray-900 flex flex-wrap items-center gap-1.5">{c.title} {tests('chapter', c.id)}</h3>
                  {controls('chapter', c, ci, chapters.length, many(topics.length, 'topic'))}
                </div>
                <ul className="divide-y divide-gray-50">{topics.map((t, ti) => (
                  <li key={t.id} className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-sm">
                    <span className="min-w-0 flex flex-wrap items-center gap-1.5">
                      <button className="font-medium text-gray-900 hover:text-[#0056D2] text-left" onClick={() => edit(t)}>{t.title}</button>
                      {t.video_url && <Badge label="Video" color="#0F7A4E" bg="#E6F6EE" />}{(t.notes_url || t.body) && <Badge label="Notes" color="#92500A" bg="#FFF4E0" />}{!!t.is_free && <Badge label="Free" color="#6D28D9" bg="#F5F3FF" />}{tests('lesson', t.id)}
                    </span>
                    <span className="flex items-center"><button className={btnGhost} aria-label={`Edit ${t.title}`} onClick={() => edit(t)}>Edit</button>{controls('lesson', t, ti, topics.length)}</span>
                  </li>
                ))}</ul>
                <div className="px-4 py-2.5 flex flex-wrap gap-2 border-t border-gray-50">
                  <button className={btnGhost} onClick={() => openTopic(newTopic(c.id))}>+ Add topic</button>
                  <button className={btnGhost} onClick={() => openAsk({ title: `Add a test to ${c.title}`, op: 'addTest', fields: { kind: 'chapter', id: c.id }, kind: 'test', value: '' })}>+ Chapter test</button>
                </div>
              </section>
            ); })}
          </div>
        </details>
      ); })}</div>

      {ask && (
        <Modal title={ask.title} onClose={() => setAsk(null)} footer={<button className={btnPrimary} disabled={busy || !ask.value.trim()} onClick={submitAsk}>{busy ? 'Saving…' : 'Save'}</button>}>
          {err && <p role="alert" className="mb-3 text-sm text-red-600">{err}</p>}
          {ask.kind === 'name' ? (
            <label><span className={labelCls}>Name</span><input autoFocus className={inputCls} value={ask.value} onChange={(e) => setAsk({ ...ask, value: e.target.value })} onKeyDown={(e) => e.key === 'Enter' && !busy && ask.value.trim() && submitAsk()} /></label>
          ) : (
            <label><span className={labelCls}>{ask.kind === 'subject' ? 'Subject' : 'Test'}</span>
              <select className={inputCls} value={ask.value} onChange={(e) => setAsk({ ...ask, value: e.target.value })}>
                <option value="">Choose…</option>
                {ask.kind === 'subject' ? data.subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>) : data.tests.map((t) => <option key={t.id} value={t.id}>{t.title} ({t.qcount} questions{t.status === 'published' ? '' : ', draft'})</option>)}
              </select>
              {ask.kind === 'subject' && <span className="mt-2 block text-xs text-gray-500">A subject that is not in the list can be added on the Subjects & Syllabus page.</span>}</label>
          )}
        </Modal>
      )}
      {topic && <TopicForm d={topic} set={setTopic} tests={data.tests} busy={busy} err={err} onSave={() => run(topic.id ? 'editTopic' : 'addTopic', topic)} />}
    </div>
  );
}
