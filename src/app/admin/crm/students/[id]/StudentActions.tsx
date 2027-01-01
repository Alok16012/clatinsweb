'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { btnSecondary } from '@/components/admin/AdminUI';
import { adminApi } from '@/lib/adminApi';
import { DELETE_NOTE, DELETED, type Batch, type Student } from '@/lib/students';
import StudentForm from '../StudentForm';

export default function StudentActions({ student, batches }: { student: Student; batches: Batch[] }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  async function remove() {
    if (!confirm(`Delete ${student.name}?\n\n${DELETE_NOTE}`)) return;
    try { await adminApi(`/api/admin/crm/students/${student.id}`, 'DELETE'); router.push('/admin/crm/students'); router.refresh(); } catch (e) { alert((e as Error).message); }
  }
  if (student.status === DELETED.value) return <button className={btnSecondary} onClick={async () => { try { await adminApi('/api/admin/crm/students/bulk', 'POST', { ids: [student.id], action: 'restore' }); router.refresh(); } catch (e) { alert((e as Error).message); } }}>Restore</button>;
  return (
    <>
      <button className={btnSecondary} onClick={() => setEditing(true)}>Edit</button>
      <button className="px-2 text-sm font-semibold text-red-600 hover:underline" onClick={remove}>Delete</button>
      {editing && <StudentForm initial={student} batches={batches} onClose={() => setEditing(false)} />}
    </>
  );
}
