import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import {
  SESSION_COOKIE_NAME,
  type UserRole,
  verifySessionToken,
} from '@/lib/authToken';

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  status: 'Aktif' | 'Nonaktif';
}

export function mapPrismaRoleToLabel(role: string): UserRole {
  if (role === 'Super_Admin' || role === 'Super Admin') return 'Super Admin';
  if (role === 'Admin_Operasional' || role === 'Admin Operasional') return 'Admin Operasional';
  return 'Mekanik';
}

export function mapLabelToPrismaRole(
  role: string
): 'Super_Admin' | 'Admin_Operasional' | 'Mekanik' {
  if (role === 'Super Admin' || role === 'Super_Admin') return 'Super_Admin';
  if (role === 'Admin Operasional' || role === 'Admin_Operasional') return 'Admin_Operasional';
  return 'Mekanik';
}

export async function getAuthenticatedUser(request?: NextRequest): Promise<AuthUser | null> {
  const token = request
    ? request.cookies.get(SESSION_COOKIE_NAME)?.value
    : (await cookies()).get(SESSION_COOKIE_NAME)?.value;

  const session = await verifySessionToken(token);
  if (!session) return null;

  const dbUser = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { id: true, name: true, email: true, role: true, status: true },
  });

  if (!dbUser || dbUser.status !== 'Aktif') return null;

  return {
    id: dbUser.id,
    name: dbUser.name,
    email: dbUser.email,
    role: mapPrismaRoleToLabel(dbUser.role),
    status: dbUser.status,
  };
}

export async function requireRole(
  request: NextRequest,
  allowedRoles: UserRole[]
): Promise<{ user: AuthUser; response?: never } | { user?: never; response: NextResponse }> {
  const user = await getAuthenticatedUser(request);
  if (!user) {
    return {
      response: NextResponse.json(
        { success: false, error: 'Sesi tidak valid atau telah berakhir. Silakan login kembali.' },
        { status: 401 }
      ),
    };
  }

  if (!allowedRoles.includes(user.role)) {
    return {
      response: NextResponse.json(
        { success: false, error: 'Anda tidak memiliki hak akses untuk tindakan ini.' },
        { status: 403 }
      ),
    };
  }

  return { user };
}
