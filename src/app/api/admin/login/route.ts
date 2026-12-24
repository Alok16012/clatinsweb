import { NextRequest, NextResponse } from 'next/server';
import { checkPassword, createSessionToken, SESSION_COOKIE, sessionResponse } from '@/lib/auth';
import { memberLogin } from '@/lib/team';

/** Owner: { password }. Team member: { username, password }. */
export async function POST(request: NextRequest) {
  const { password, username } = (await request.json().catch(() => null)) ?? {};

  if (typeof username === 'string' && username.trim()) {
    try {
      const result = await memberLogin(username, password);
      if ('error' in result) return NextResponse.json({ error: result.error }, { status: result.status });
      return sessionResponse(createSessionToken(result.member));
    } catch (e) {
      console.error('[login]', e);
      return NextResponse.json({ error: 'Could not check this login. Please try again.' }, { status: 503 });
    }
  }

  if (!checkPassword(password)) {
    return NextResponse.json({ error: 'Invalid password' }, { status: 401 });
  }
  return sessionResponse(createSessionToken());
}

export async function DELETE() {
  const response = NextResponse.json({ success: true });
  response.cookies.delete(SESSION_COOKIE);
  return response;
}
