import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // API tokens are for blogs only: create, read one, update. Everything else in
  // the admin API is closed to them. The token itself is checked in the route.
  if (pathname.startsWith('/api/admin')) {
    const allowed =
      (request.method === 'POST' && /^\/api\/admin\/blogs\/?$/.test(pathname)) ||
      (['GET', 'PUT'].includes(request.method) && /^\/api\/admin\/blogs\/[^/]+\/?$/.test(pathname));
    if (allowed || !/^Bearer\b/i.test(request.headers.get('authorization') ?? '')) return NextResponse.next();
    console.warn(`[blog-api] 403 not allowed for API tokens: ${request.method} ${pathname}`);
    return NextResponse.json({ error: 'Forbidden: this token can only create, read and update blogs' }, { status: 403 });
  }

  // Optimistic gate only (is there a session cookie of the right shape?).
  // The signature and the person's access are checked on every admin page and API.
  if (pathname.startsWith('/admin') && !pathname.startsWith('/admin/login')) {
    const session = request.cookies.get('admin_session');
    if (!/^\d+(\.\d+)?\.[\w-]+$/.test(session?.value ?? '')) {
      const login = new URL('/admin/login', request.url);
      if (pathname !== '/admin') login.searchParams.set('next', pathname + request.nextUrl.search);
      return NextResponse.redirect(login);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/admin/:path*',
    // Only requests that carry an API token, so normal admin uploads skip this.
    { source: '/api/admin/:path*', has: [{ type: 'header', key: 'authorization' }] },
  ],
};
