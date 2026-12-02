import { NextRequest, NextResponse } from 'next/server';
import {
  canAccessPath,
  createSessionToken,
  SESSION_COOKIE_NAME,
  verifySessionToken,
} from '@/lib/authToken';

function buildRedirectUrl(request: NextRequest, targetPath: string): URL {
  const forwardedHost = request.headers.get('x-forwarded-host')?.split(',')[0]?.trim();
  const forwardedProto =
    request.headers.get('x-forwarded-proto')?.split(',')[0]?.trim() || 'https';

  if (forwardedHost) {
    return new URL(targetPath, `${forwardedProto}://${forwardedHost}`);
  }
  return new URL(targetPath, request.url);
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/api/auth') ||
    pathname === '/favicon.ico'
  ) {
    return NextResponse.next();
  }

  if (pathname.startsWith('/api/')) {
    return NextResponse.next();
  }

  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = await verifySessionToken(token);

  if (pathname === '/login') {
    if (session) {
      return NextResponse.redirect(buildRedirectUrl(request, '/'));
    }
    return NextResponse.next();
  }

  if (!session) {
    const loginUrl = buildRedirectUrl(request, '/login');
    if (token) {
      loginUrl.searchParams.set('reason', 'timeout');
    }
    if (pathname !== '/') {
      loginUrl.searchParams.set('next', pathname);
    }
    const redirectRes = NextResponse.redirect(loginUrl);
    if (token) {
      redirectRes.cookies.set({
        name: SESSION_COOKIE_NAME,
        value: '',
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        maxAge: 0,
      });
    }
    return redirectRes;
  }

  if (!canAccessPath(session.role, pathname)) {
    return NextResponse.redirect(buildRedirectUrl(request, '/'));
  }

  // Sliding session: refresh lastActivity when user navigates pages
  const response = NextResponse.next();
  const refreshedToken = await createSessionToken({
    userId: session.userId,
    name: session.name,
    email: session.email,
    role: session.role,
  });
  response.cookies.set({
    name: SESSION_COOKIE_NAME,
    value: refreshedToken,
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
  });
  return response;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
