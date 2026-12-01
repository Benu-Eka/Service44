import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { ok, fail, serverError } from '@/lib/apiResponse';
import { requireRole } from '@/lib/serverAuth';

// GET /api/service-types — List all service types
export async function GET(request: NextRequest) {
  const auth = await requireRole(request, ['Super Admin', 'Admin Operasional', 'Mekanik']);
  if (auth.response) return auth.response;

  try {
    const status = request.nextUrl.searchParams.get('status');

    const where: Record<string, unknown> = {};
    if (status && status !== 'Semua') {
      where.status = status;
    }

    const serviceTypes = await prisma.serviceType.findMany({
      where,
      orderBy: { id: 'asc' },
    });

    return ok(serviceTypes);
  } catch (err) {
    return serverError(err);
  }
}

// POST /api/service-types — Add a new service type
export async function POST(request: NextRequest) {
  const auth = await requireRole(request, ['Super Admin', 'Admin Operasional']);
  if (auth.response) return auth.response;

  try {
    const body = await request.json();
    const { code, name, intervalKm, intervalDays, defaultCost, description, status } = body;

    if (!name) return fail('Nama jenis servis wajib diisi.');

    const existing = code ? await prisma.serviceType.findUnique({ where: { code } }) : null;
    if (existing) return fail(`Kode "${code}" sudah digunakan.`, 409);

    const serviceType = await prisma.serviceType.create({
      data: {
        code: (code || `SRV-${Date.now().toString().slice(-4)}`).trim().toUpperCase(),
        name: name.trim(),
        intervalKm: Math.max(500, Number(intervalKm) || 2000),
        intervalDays: Math.max(7, Number(intervalDays) || 60),
        defaultCost: Math.max(0, Number(defaultCost) || 0),
        description: description?.trim() || null,
        status: status === 'Nonaktif' ? 'Nonaktif' : 'Aktif',
      },
    });

    return ok(serviceType, 201);
  } catch (err) {
    return serverError(err);
  }
}
