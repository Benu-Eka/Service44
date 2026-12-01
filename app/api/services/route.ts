import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { ok, fail, serverError } from '@/lib/apiResponse';
import { requireRole } from '@/lib/serverAuth';

// GET /api/services — List service records
export async function GET(request: NextRequest) {
  const auth = await requireRole(request, ['Super Admin', 'Admin Operasional', 'Mekanik']);
  if (auth.response) return auth.response;

  try {
    const { searchParams } = request.nextUrl;
    const search = searchParams.get('search')?.trim();
    const dateFilter = searchParams.get('date');
    const serviceType = searchParams.get('serviceType');
    const page = Math.max(1, Number(searchParams.get('page') || 1));
    const pageSize = Math.min(200, Math.max(1, Number(searchParams.get('pageSize') || 10)));

    const where: Record<string, unknown> = {};

    if (search) {
      where.OR = [
        { motorcycle: { plateNumber: { contains: search } } },
        { motorcycle: { name: { contains: search } } },
        { serviceType: { name: { contains: search } } },
      ];
    }
    if (dateFilter) {
      where.serviceDate = new Date(dateFilter);
    }
    if (serviceType && serviceType !== 'Semua') {
      where.serviceType = { name: serviceType };
    }

    const [records, total] = await Promise.all([
      prisma.serviceRecord.findMany({
        where,
        include: {
          motorcycle: { select: { plateNumber: true, name: true } },
          serviceType: { select: { name: true, intervalKm: true, intervalDays: true } },
          recorder: { select: { name: true } },
        },
        orderBy: { serviceDate: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.serviceRecord.count({ where }),
    ]);

    return ok({ records, total, page, pageSize, totalPages: Math.ceil(total / pageSize) });
  } catch (err) {
    return serverError(err);
  }
}

// POST /api/services — Create a service record
export async function POST(request: NextRequest) {
  const auth = await requireRole(request, ['Super Admin', 'Admin Operasional']);
  if (auth.response) return auth.response;

  try {
    const body = await request.json();
    const {
      motorcycleId,
      serviceTypeId,
      serviceDate,
      odometer,
      mechanic,
      workshop,
      cost,
      status,
      description,
      nextScheduleDate,
    } = body;

    if (!motorcycleId || !serviceTypeId || !serviceDate) {
      return fail('motorcycleId, serviceTypeId, dan serviceDate wajib diisi.');
    }

    const motorcycle = await prisma.motorcycle.findUnique({ where: { id: Number(motorcycleId) } });
    if (!motorcycle) return fail('Motor tidak ditemukan.', 404);

    const srvType = await prisma.serviceType.findUnique({ where: { id: Number(serviceTypeId) } });
    if (!srvType) return fail('Jenis servis tidak ditemukan.', 404);

    // Prevent accidental rapid duplicate submission (same unit, service type, date, odometer within 10s)
    const tenSecondsAgo = new Date(Date.now() - 10_000);
    const odometerValue = Number(odometer) || motorcycle.odometer;
    const recentDuplicate = await prisma.serviceRecord.findFirst({
      where: {
        motorcycleId: Number(motorcycleId),
        serviceTypeId: Number(serviceTypeId),
        serviceDate: new Date(serviceDate),
        odometer: odometerValue,
        createdAt: { gte: tenSecondsAgo },
      },
    });
    if (recentDuplicate) {
      return fail(
        `Data servis untuk ${motorcycle.plateNumber} sudah tersimpan (${recentDuplicate.recordNumber}). Tidak dapat menyimpan data ganda.`,
        409
      );
    }

    // Generate unique record number safely even if previous records were deleted
    const year = new Date(serviceDate).getFullYear();
    const latestRecord = await prisma.serviceRecord.findFirst({
      where: {
        recordNumber: { startsWith: `SRV-${year}-` },
      },
      orderBy: { recordNumber: 'desc' },
      select: { recordNumber: true },
    });
    const lastSeq = latestRecord
      ? Number(latestRecord.recordNumber.split('-')[2] || 0)
      : 0;
    const nextSeq = Number.isNaN(lastSeq) ? 1 : lastSeq + 1;
    const recordNumber = `SRV-${year}-${String(nextSeq).padStart(3, '0')}`;

    // Compute next schedule date if not provided
    let computedNextDate = nextScheduleDate ? new Date(nextScheduleDate) : null;
    if (!computedNextDate) {
      const base = new Date(serviceDate);
      base.setDate(base.getDate() + srvType.intervalDays);
      computedNextDate = base;
    }

    // Create service record + update motorcycle in a transaction
    const result = await prisma.$transaction(async (tx) => {
      const record = await tx.serviceRecord.create({
        data: {
          recordNumber,
          motorcycleId: Number(motorcycleId),
          serviceTypeId: Number(serviceTypeId),
          serviceDate: new Date(serviceDate),
          odometer: odometerValue,
          mechanic: mechanic?.trim() || '',
          workshop: workshop?.trim() || 'Bengkel Internal GARASI44',
          cost: Math.max(0, Number(cost) || 0),
          status: status === 'Proses' ? 'Proses' : status === 'Menunggu Sparepart' ? 'Menunggu_Sparepart' : 'Selesai',
          description: description?.trim() || null,
          nextScheduleDate: computedNextDate,
        },
        include: {
          motorcycle: { select: { plateNumber: true, name: true } },
          serviceType: { select: { name: true, intervalKm: true, intervalDays: true } },
        },
      });

      // Update motorcycle's odometer, last/next service dates, and status
      await tx.motorcycle.update({
        where: { id: Number(motorcycleId) },
        data: {
          odometer: Math.max(motorcycle.odometer, odometerValue),
          lastServiceDate: new Date(serviceDate),
          nextServiceDate: computedNextDate,
          serviceStatus: 'Aman',
        },
      });

      return record;
    });

    return ok(result, 201);
  } catch (err) {
    return serverError(err);
  }
}
