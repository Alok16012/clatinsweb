import { isOnlineBatch, type Option } from './lists';
import { websitePrograms } from './listStore';
import { appStudents, type AppStudent } from './lmsStudents';
import type { Batch, Person, Student } from './students';

/** Office students and app students as one list. The same person in both is one row, found by email, or by phone and name. */
export async function everyone(students: Student[], batches: Batch[], deleted: Student[] = []): Promise<{ people: Person[]; programs: Option[]; app: boolean }> {
  const [programs, app] = await Promise.all([websitePrograms().catch(() => []), appStudents()]);
  const ten = (p: string) => p.replace(/\D/g, '').slice(-10), left = new Set(app ?? []);
  const people = students.map((s): Person => {
    const batch = batches.find((b) => b.id === s.batch_id), a = s.status === 'pending' ? undefined : [...left].find((x) => sameStudent(s, x, ten));
    if (a) left.delete(a);
    const online = !!batch && isOnlineBatch(programs, batch);
    return { ...s, app_id: a?.id ?? '', online: online || !!a?.online, offline: !online, batches: [...new Set([batch?.name ?? '', ...(a ? a.batches : [])].filter(Boolean))] };
  });
  // Someone deleted here whose app login holds nothing any more is not shown again as an app student.
  for (const a of left) if (a.courses.length || a.batches.length || !deleted.some((s) => sameStudent(s, a, ten))) people.push({
    id: 0, created_at: a.joined, roll: '', name: a.name, phone: a.phone, email: a.email, dob: '', guardian_name: '', guardian_phone: '', address: '', school: '', target: '', batch_id: null, shift: '', joined: a.joined,
    status: a.active ? 'active' : 'left', left_on: '', documents: [], kit: [], notes: '', lead_id: null, app_id: a.id, online: a.online, offline: a.offline, batches: a.batches.length ? a.batches : a.courses,
  });
  return { people: people.sort((x, y) => x.name.localeCompare(y.name)), programs, app: !!app };
}
const sameStudent = (s: Student, a: AppStudent, ten: (p: string) => string) =>
  (!!s.email && s.email.toLowerCase() === a.email.toLowerCase()) || (ten(a.phone).length === 10 && [s.phone, s.guardian_phone].some((p) => ten(p) === ten(a.phone)) && s.name.trim().toLowerCase() === a.name.trim().toLowerCase());
