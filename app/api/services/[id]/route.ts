import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { ok, fail, serverError } from '@/lib/apiResponse';
import { requireRole } from '@/lib/serverAuth';

// GET /api/services/[id]
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireRole(request, ['Super Admin', 'Admin Operasional', 'Mekanik']);
  if (auth.response) return auth.response;

  try {
    const { id } = await params;
    const record = await prisma.serviceRecord.findUnique({
      where: { id: Number(id) },
      include: {
        motorcycle: true,
        serviceType: true,
        recorder: { select: { name: true, role: true } },
      },
    });
    if (!record) return fail('Data servis tidak ditemukan.', 404);
    return ok(record);
  } catch (err) {
    return serverError(err);
  }
}

// PATCH /api/services/[id] — Super Admin only
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireRole(request, ['Super Admin']);
  if (auth.response) return auth.response;

  try {
    const { id } = await params;
    const numericId = Number(id);
    const existing = Number.isNaN(numericId)
      ? await prisma.serviceRecord.findUnique({ where: { recordNumber: id } })
      : await prisma.serviceRecord.findUnique({ where: { id: numericId } });

    if (!existing) return fail('Data servis tidak ditemukan.', 404);

    const body = await request.json();
    const updateData: Record<string, unknown> = {};

    if (body.serviceTypeId !== undefined) {
      const srvType = await prisma.serviceType.findUnique({
        where: { id: Number(body.serviceTypeId) },
      });
      if (!srvType) return fail('Jenis servis tidak ditemukan.', 404);
      updateData.serviceTypeId = srvType.id;
    }
    if (body.serviceDate) {
      updateData.serviceDate = new Date(body.serviceDate);
    }
    if (body.odometer !== undefined) {
      updateData.odometer = Math.max(0, Number(body.odometer) || 0);
    }
    if (body.mechanic !== undefined) {
      updateData.mechanic = String(body.mechanic).trim();
    }
    if (body.workshop !== undefined) {
      updateData.workshop = String(body.workshop).trim() || 'Bengkel Internal GARASI44';
    }
    if (body.cost !== undefined) {
      updateData.cost = Math.max(0, Number(body.cost) || 0);
    }
    if (body.status) {
      updateData.status =
        body.status === 'Proses'
          ? 'Proses'
          : body.status === 'Menunggu Sparepart' || body.status === 'Menunggu_Sparepart'
            ? 'Menunggu_Sparepart'
            : 'Selesai';
    }
    if (body.description !== undefined) {
      updateData.description = body.description ? String(body.description).trim() : null;
    }
    if (body.nextScheduleDate !== undefined) {
      updateData.nextScheduleDate = body.nextScheduleDate ? new Date(body.nextScheduleDate) : null;
    }

    const updated = await prisma.serviceRecord.update({
      where: { id: existing.id },
      data: updateData,
      include: {
        motorcycle: { select: { plateNumber: true, name: true } },
        serviceType: { select: { name: true, intervalKm: true, intervalDays: true } },
      },
    });

    return ok(updated);
  } catch (err) {
    return serverError(err);
  }
}

// DELETE /api/services/[id] — Super Admin only
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireRole(request, ['Super Admin']);
  if (auth.response) return auth.response;

  try {
    const { id } = await params;
    const numericId = Number(id);
    const existing = Number.isNaN(numericId)
      ? await prisma.serviceRecord.findUnique({ where: { recordNumber: id } })
      : await prisma.serviceRecord.findUnique({ where: { id: numericId } });

    if (!existing) return fail('Data servis tidak ditemukan.', 404);

    await prisma.serviceRecord.delete({ where: { id: existing.id } });
    return ok({ deletedId: existing.id, recordNumber: existing.recordNumber });
  } catch (err) {
    return serverError(err);
  }
}
