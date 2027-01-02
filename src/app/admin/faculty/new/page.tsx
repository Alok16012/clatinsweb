export const dynamic = "force-dynamic";
import { can } from '@/lib/access';
import { requirePage } from '@/lib/auth';
import FacultyForm from '../FacultyForm';
import type { FacultyMember } from '@/data/faculty';

const emptyMember: FacultyMember = {
  slug: '', name: '', designation: '', subject: '', specialization: '',
  rating: 4.5, students: '', experience: '', avatar: '', color: '#08BD80',
  photo: '', bg: '#E6FAF4', tags: [''], bio: '', education: [''], achievements: [''],
  courses: [''], expertise: [{ area: '', level: 80 }],
};

export default async function NewFacultyPage() {
  const who = await requirePage('lms');
  return <FacultyForm member={emptyMember} isNew={true} staff={can(who, 'accounts') ? { phone: '', joined: '', salary: '', pay_mode: 'monthly', day_rate: '', rate_online: '', rate_offline: '' } : null} />;
}
