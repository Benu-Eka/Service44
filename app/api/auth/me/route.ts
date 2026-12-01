import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/serverAuth';
import {
  createSessionToken,
  getIdleTimeoutSeconds,
  SESSION_COOKIE_NAME,
} from '@/lib/authToken';

// GET /api/auth/me — Returns current user & idle timeout; ?touch=1 refreshes sliding session cookie
export async function GET(request: NextRequest) {
  const user = await getAuthenticatedUser(request);
  if (!user) {
    const res = NextResponse.json(
      { success: false, error: 'Sesi berakhir atau belum login.' },
      { status: 401 }
    );
    res.cookies.set({
      name: SESSION_COOKIE_NAME,
      value: '',
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 0,
    });
    return res;
  }

  const idleTimeoutSeconds = getIdleTimeoutSeconds(user.role);
  const response = NextResponse.json({
    success: true,
    data: {
      ...user,
      idleTimeoutSeconds,
    },
  });

  if (request.nextUrl.searchParams.get('touch') === '1') {
    const refreshedToken = await createSessionToken({
      userId: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    });
    response.cookies.set({
      name: SESSION_COOKIE_NAME,
      value: refreshedToken,
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    });
  }

  return response;
}
