import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { ok, serverError } from '@/lib/apiResponse';
import { requireRole } from '@/lib/serverAuth';

// PATCH /api/service-types/[id]
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireRole(request, ['Super Admin', 'Admin Operasional']);
  if (auth.response) return auth.response;

  try {
    const { id } = await params;
    const body = await request.json();
    const updateData: Record<string, unknown> = {};

    if (body.code) updateData.code = body.code.trim().toUpperCase();
    if (body.name) updateData.name = body.name.trim();
    if (body.intervalKm !== undefined) updateData.intervalKm = Math.max(500, Number(body.intervalKm));
    if (body.intervalDays !== undefined) updateData.intervalDays = Math.max(7, Number(body.intervalDays));
    if (body.defaultCost !== undefined) updateData.defaultCost = Math.max(0, Number(body.defaultCost));
    if (body.description !== undefined) updateData.description = body.description?.trim() || null;
    if (body.status) updateData.status = body.status === 'Nonaktif' ? 'Nonaktif' : 'Aktif';

    const serviceType = await prisma.serviceType.update({
      where: { id: Number(id) },
      data: updateData,
    });

    return ok(serviceType);
  } catch (err) {
    return serverError(err);
  }
}
