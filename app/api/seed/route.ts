import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { DEMO_MOTORCYCLES, DEMO_SERVICE_RECORDS } from '@/lib/demoData';
import { requireRole } from '@/lib/serverAuth';

export async function POST(request: NextRequest) {
  const auth = await requireRole(request, ['Super Admin']);
  if (auth.response) return auth.response;

  try {
    const existingMotors = await prisma.motorcycle.count();
    if (existingMotors > 0) {
      return NextResponse.json({
        success: false,
        message: `Database sudah memiliki ${existingMotors} data motor. Seeding dilewati.`,
      });
    }

    // 1. Seed motorcycles
    const motorMap = new Map<string, number>();
    for (const m of DEMO_MOTORCYCLES) {
      const created = await prisma.motorcycle.create({
        data: {
          plateNumber: m.plateNumber,
          name: m.name,
          brand: m.brand,
          year: m.year,
          odometer: m.odometer,
          unitStatus: m.unitStatus === 'Tidak Aktif' ? 'Tidak_Aktif' : 'Aktif',
          assignedArea: m.assignedArea,
          lastServiceDate: m.lastServiceDate ? new Date(m.lastServiceDate) : null,
          nextServiceDate: m.nextServiceDate ? new Date(m.nextServiceDate) : null,
          serviceStatus:
            m.serviceStatus === 'Segera Servis'
              ? 'Segera_Servis'
              : m.serviceStatus === 'Terlambat'
                ? 'Terlambat'
                : 'Aman',
        },
      });
      motorMap.set(m.plateNumber, created.id);
    }

    // 2. Fetch service types map
    const serviceTypes = await prisma.serviceType.findMany();
    const typeMap = new Map<string, number>();
    for (const st of serviceTypes) {
      typeMap.set(st.name, st.id);
    }

    // 3. Seed demo service records
    const defaultUser = await prisma.user.findFirst();
    for (const s of DEMO_SERVICE_RECORDS) {
      const mId = motorMap.get(s.plateNumber);
      const stId = typeMap.get(s.serviceType) || serviceTypes[0]?.id;
      if (mId && stId) {
        await prisma.serviceRecord.create({
          data: {
            recordNumber: s.id,
            motorcycleId: mId,
            serviceTypeId: stId,
            serviceDate: new Date(s.date),
            odometer: s.odometer,
            mechanic: s.mechanic,
            workshop: s.workshop,
            cost: s.cost,
            status:
              s.status === 'Proses'
                ? 'Proses'
                : s.status === 'Menunggu Sparepart'
                  ? 'Menunggu_Sparepart'
                  : 'Selesai',
            description: s.description,
            nextScheduleDate: s.nextScheduleDate ? new Date(s.nextScheduleDate) : null,
            recordedBy: defaultUser?.id,
          },
        });
      }
    }

    return NextResponse.json({
      success: true,
      message: `Berhasil mengimpor 44 armada motor dan riwayat servis ke database MySQL service44.`,
    });
  } catch (error) {
    console.error('Seed error:', error);
    return NextResponse.json(
      { success: false, error: (error as Error).message },
      { status: 500 }
    );
  }
}
