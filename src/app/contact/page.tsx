import { shownOptions } from '@/lib/listStore';
import ContactPage from './ContactPage';

/** The course and exam questions offer what the website has now, the same as the CRM. */
export default async function Page() {
  const [programs, exams] = await Promise.all([shownOptions('programs').catch(() => []), shownOptions('exams').catch(() => [])]);
  return <ContactPage programs={programs.map(({ value, group, parent }) => ({ value, group, parent }))} exams={exams.map((e) => e.value)} />;
}
