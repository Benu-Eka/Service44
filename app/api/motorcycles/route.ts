import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { ok, fail, serverError } from '@/lib/apiResponse';
import { requireRole } from '@/lib/serverAuth';

// GET /api/motorcycles — List all motorcycles
export async function GET(request: NextRequest) {
  const auth = await requireRole(request, ['Super Admin', 'Admin Operasional', 'Mekanik']);
  if (auth.response) return auth.response;

  try {
    const { searchParams } = request.nextUrl;
    const status = searchParams.get('status');
    const serviceStatus = searchParams.get('serviceStatus');
    const search = searchParams.get('search')?.trim();

    const where: Record<string, unknown> = {};
    if (status && status !== 'Semua') {
      where.unitStatus = status === 'Aktif' ? 'Aktif' : 'Tidak_Aktif';
    }
    if (serviceStatus && serviceStatus !== 'Semua') {
      const ssMap: Record<string, string> = {
        Aman: 'Aman',
        'Segera Servis': 'Segera_Servis',
        Terlambat: 'Terlambat',
      };
      where.serviceStatus = ssMap[serviceStatus] ?? serviceStatus;
    }
    if (search) {
      where.OR = [
        { plateNumber: { contains: search } },
        { name: { contains: search } },
        { assignedArea: { contains: search } },
      ];
    }

    const motorcycles = await prisma.motorcycle.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });

    return ok(motorcycles);
  } catch (err) {
    return serverError(err);
  }
}

// POST /api/motorcycles — Add a new motorcycle
export async function POST(request: NextRequest) {
  const auth = await requireRole(request, ['Super Admin', 'Admin Operasional']);
  if (auth.response) return auth.response;

  try {
    const body = await request.json();
    const { plateNumber, name, brand, year, odometer, unitStatus, assignedArea } = body;

    if (!plateNumber || !name) {
      return fail('plateNumber dan name wajib diisi.');
    }

    const existing = await prisma.motorcycle.findUnique({ where: { plateNumber } });
    if (existing) {
      return fail(`Motor dengan nopol "${plateNumber}" sudah terdaftar.`, 409);
    }

    const motorcycle = await prisma.motorcycle.create({
      data: {
        plateNumber: plateNumber.trim().toUpperCase(),
        name: name.trim(),
        brand: brand?.trim() || 'Honda',
        year: Number(year) || 2024,
        odometer: Number(odometer) || 0,
        unitStatus: unitStatus === 'Tidak Aktif' ? 'Tidak_Aktif' : 'Aktif',
        assignedArea: assignedArea?.trim() || 'Operasional Pusat',
        serviceStatus: 'Aman',
      },
    });

    return ok(motorcycle, 201);
  } catch (err) {
    return serverError(err);
  }
}
