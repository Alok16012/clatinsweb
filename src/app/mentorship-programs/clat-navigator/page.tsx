import { permanentRedirect } from 'next/navigation';

export default function ClatNavigatorRedirectPage() {
  permanentRedirect('/courses?cat=mentorship');
}
