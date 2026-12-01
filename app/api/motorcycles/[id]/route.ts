import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { ok, fail, serverError } from '@/lib/apiResponse';
import { requireRole } from '@/lib/serverAuth';

// GET /api/motorcycles/[id]
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireRole(request, ['Super Admin', 'Admin Operasional', 'Mekanik']);
  if (auth.response) return auth.response;

  try {
    const { id } = await params;
    const motorcycle = await prisma.motorcycle.findUnique({
      where: { id: Number(id) },
      include: {
        serviceRecords: {
          include: { serviceType: true },
          orderBy: { serviceDate: 'desc' },
          take: 10,
        },
      },
    });
    if (!motorcycle) return fail('Motor tidak ditemukan.', 404);
    return ok(motorcycle);
  } catch (err) {
    return serverError(err);
  }
}

// PATCH /api/motorcycles/[id] — Super Admin only
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireRole(request, ['Super Admin']);
  if (auth.response) return auth.response;

  try {
    const { id } = await params;
    const numericId = Number(id);
    if (Number.isNaN(numericId)) return fail('ID motor tidak valid.');

    const body = await request.json();
    const updateData: Record<string, unknown> = {};

    if (body.plateNumber) {
      const normalizedPlate = String(body.plateNumber).trim().toUpperCase();
      const duplicate = await prisma.motorcycle.findFirst({
        where: { plateNumber: normalizedPlate, id: { not: numericId } },
      });
      if (duplicate) {
        return fail(`Nomor polisi "${normalizedPlate}" sudah digunakan unit lain.`, 409);
      }
      updateData.plateNumber = normalizedPlate;
    }
    if (body.name) updateData.name = String(body.name).trim();
    if (body.brand) updateData.brand = String(body.brand).trim();
    if (body.year) updateData.year = Number(body.year);
    if (body.odometer !== undefined) updateData.odometer = Math.max(0, Number(body.odometer) || 0);
    if (body.unitStatus) {
      updateData.unitStatus = body.unitStatus === 'Tidak Aktif' ? 'Tidak_Aktif' : 'Aktif';
    }
    if (body.assignedArea !== undefined) updateData.assignedArea = String(body.assignedArea).trim();

    const motorcycle = await prisma.motorcycle.update({
      where: { id: numericId },
      data: updateData,
    });

    return ok(motorcycle);
  } catch (err) {
    return serverError(err);
  }
}

// DELETE /api/motorcycles/[id]
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireRole(request, ['Super Admin', 'Admin Operasional']);
  if (auth.response) return auth.response;

  try {
    const { id } = await params;
    const numericId = Number(id);
    if (Number.isNaN(numericId)) return fail('ID motor tidak valid.');

    const existing = await prisma.motorcycle.findUnique({ where: { id: numericId } });
    if (!existing) return fail('Motor tidak ditemukan.', 404);

    await prisma.$transaction([
      prisma.serviceRecord.deleteMany({ where: { motorcycleId: numericId } }),
      prisma.motorcycle.delete({ where: { id: numericId } }),
    ]);

    return ok({ deletedId: numericId, plateNumber: existing.plateNumber });
  } catch (err) {
    return serverError(err);
  }
}
