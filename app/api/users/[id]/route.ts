import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { ok, fail, serverError } from '@/lib/apiResponse';
import { hashPassword } from '@/lib/password';
import { mapLabelToPrismaRole, mapPrismaRoleToLabel, requireRole } from '@/lib/serverAuth';

// PATCH /api/users/[id] — Super Admin only
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireRole(request, ['Super Admin']);
  if (auth.response) return auth.response;

  try {
    const { id } = await params;
    const numericId = Number(id);
    if (Number.isNaN(numericId)) return fail('ID pengguna tidak valid.');

    const body = await request.json();
    const updateData: Record<string, unknown> = {};

    if (typeof body.name === 'string' && body.name.trim()) {
      updateData.name = body.name.trim();
    }
    if (typeof body.email === 'string' && body.email.trim()) {
      updateData.email = body.email.trim().toLowerCase();
    }
    if (body.status) {
      updateData.status = body.status === 'Nonaktif' ? 'Nonaktif' : 'Aktif';
    }
    if (body.role) {
      updateData.role = mapLabelToPrismaRole(body.role);
    }
    if (typeof body.password === 'string' && body.password.length > 0) {
      if (body.password.length < 6) {
        return fail('Password baru minimal 6 karakter.');
      }
      updateData.passwordHash = hashPassword(body.password);
    }

    const user = await prisma.user.update({
      where: { id: numericId },
      data: updateData,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        status: true,
        lastActive: true,
      },
    });

    return ok({ ...user, role: mapPrismaRoleToLabel(user.role) });
  } catch (err) {
    return serverError(err);
  }
}

// DELETE /api/users/[id] — Super Admin only
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireRole(request, ['Super Admin']);
  if (auth.response) return auth.response;

  try {
    const { id } = await params;
    const numericId = Number(id);
    if (Number.isNaN(numericId)) return fail('ID pengguna tidak valid.');

    if (auth.user.id === numericId) {
      return fail('Tidak dapat menghapus akun yang sedang digunakan untuk login.');
    }

    await prisma.user.delete({ where: { id: numericId } });
    return ok({ deletedId: numericId });
  } catch (err) {
    return serverError(err);
  }
}
