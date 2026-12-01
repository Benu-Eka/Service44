import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { ok, fail, serverError } from '@/lib/apiResponse';
import { hashPassword } from '@/lib/password';
import { mapLabelToPrismaRole, mapPrismaRoleToLabel, requireRole } from '@/lib/serverAuth';

// GET /api/users — Super Admin only
export async function GET(request: NextRequest) {
  const auth = await requireRole(request, ['Super Admin']);
  if (auth.response) return auth.response;

  try {
    const search = request.nextUrl.searchParams.get('search')?.trim();

    const where: Record<string, unknown> = {};
    if (search) {
      where.OR = [
        { name: { contains: search } },
        { email: { contains: search } },
      ];
    }

    const users = await prisma.user.findMany({
      where,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        status: true,
        lastActive: true,
        createdAt: true,
      },
      orderBy: { id: 'asc' },
    });

    const formatted = users.map((u) => ({
      ...u,
      role: mapPrismaRoleToLabel(u.role),
    }));

    return ok(formatted);
  } catch (err) {
    return serverError(err);
  }
}

// POST /api/users — Super Admin only
export async function POST(request: NextRequest) {
  const auth = await requireRole(request, ['Super Admin']);
  if (auth.response) return auth.response;

  try {
    const body = await request.json();
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    const role = typeof body.role === 'string' ? body.role : 'Mekanik';

    if (!name || !email) return fail('Nama dan email wajib diisi.');
    if (password.length < 6) return fail('Password minimal 6 karakter.');

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) return fail(`Email "${email}" sudah terdaftar.`, 409);

    const user = await prisma.user.create({
      data: {
        name,
        email,
        passwordHash: hashPassword(password),
        role: mapLabelToPrismaRole(role),
        status: 'Aktif',
        lastActive: null,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        status: true,
        lastActive: true,
        createdAt: true,
      },
    });

    return ok({ ...user, role: mapPrismaRoleToLabel(user.role) }, 201);
  } catch (err) {
    return serverError(err);
  }
}
