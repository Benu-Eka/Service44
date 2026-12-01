import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { fail, serverError } from '@/lib/apiResponse';
import { verifyPassword } from '@/lib/password';
import { createSessionToken, SESSION_COOKIE_NAME } from '@/lib/authToken';
import { mapPrismaRoleToLabel } from '@/lib/serverAuth';

// POST /api/auth/login
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';

    if (!email || !password) {
      return fail('Email dan password wajib diisi.', 400);
    }

    const user = await prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        name: true,
        email: true,
        passwordHash: true,
        role: true,
        status: true,
      },
    });

    if (!user || !verifyPassword(password, user.passwordHash)) {
      return fail('Email atau password salah.', 401);
    }

    if (user.status !== 'Aktif') {
      return fail('Akun Anda sedang dinonaktifkan. Hubungi Super Admin.', 403);
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { lastActive: new Date() },
    });

    const roleLabel = mapPrismaRoleToLabel(user.role);
    const token = await createSessionToken({
      userId: user.id,
      name: user.name,
      email: user.email,
      role: roleLabel,
    });

    const response = NextResponse.json({
      success: true,
      data: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: roleLabel,
      },
    });

    response.cookies.set({
      name: SESSION_COOKIE_NAME,
      value: token,
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    });

    return response;
  } catch (err) {
    return serverError(err);
  }
}
