import { permanentRedirect } from 'next/navigation';

// Linked from the homepage banner; mentorship lives under Courses.
export default function MentorshipProgramsPage() {
  permanentRedirect('/courses?cat=mentorship');
}
