import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Optimistic gate only (is there a session cookie of the right shape?).
  // The signature is checked by isAuthenticated() on every admin page and API.
  if (pathname.startsWith('/admin') && !pathname.startsWith('/admin/login')) {
    const session = request.cookies.get('admin_session');
    if (!/^\d+\.[\w-]+$/.test(session?.value ?? '')) {
      const login = new URL('/admin/login', request.url);
      if (pathname !== '/admin') login.searchParams.set('next', pathname + request.nextUrl.search);
      return NextResponse.redirect(login);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/admin/:path*'],
};
