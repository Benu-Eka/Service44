import { prisma } from '@/lib/prisma';

export type DetailedScheduleStatus =
  | 'Terlambat'
  | 'Segera Servis'
  | 'Aman'
  | 'Belum Ada Riwayat';

export interface DetailedScheduleItem {
  key: string;
  motorcycleId: number;
  plateNumber: string;
  motorName: string;
  brand: string;
  year: number;
  assignedArea: string;
  currentOdometer: number;
  serviceTypeId: number;
  serviceTypeCode: string;
  serviceTypeName: string;
  intervalKm: number;
  intervalDays: number;
  lastServiceDate: string | null;
  lastServiceOdometer: number | null;
  nextServiceDate: string | null;
  nextTargetKm: number | null;
  daysRemaining: number | null;
  kmRemaining: number | null;
  scheduleStatus: DetailedScheduleStatus;
}

const PRIORITY_ORDER: Record<DetailedScheduleStatus, number> = {
  Terlambat: 0,
  'Segera Servis': 1,
  Aman: 2,
  'Belum Ada Riwayat': 3,
};

export async function computeFleetSchedules() {
  const [motorcycles, serviceTypes, records, settings] = await Promise.all([
    prisma.motorcycle.findMany({
      where: { unitStatus: 'Aktif' },
      orderBy: { plateNumber: 'asc' },
    }),
    prisma.serviceType.findMany({
      where: { status: 'Aktif' },
      orderBy: { id: 'asc' },
    }),
    prisma.serviceRecord.findMany({
      orderBy: [{ serviceDate: 'desc' }, { id: 'desc' }],
      select: {
        id: true,
        motorcycleId: true,
        serviceTypeId: true,
        serviceDate: true,
        odometer: true,
        nextScheduleDate: true,
      },
    }),
    prisma.appSettings.findFirst({
      select: { reminderLeadDays: true },
    }),
  ]);

  const leadDays = settings?.reminderLeadDays ?? 7;

  const latestMap = new Map<
    string,
    {
      serviceDate: Date;
      odometer: number;
      nextScheduleDate: Date | null;
    }
  >();
  for (const r of records) {
    const key = `${r.motorcycleId}:${r.serviceTypeId}`;
    if (!latestMap.has(key)) {
      latestMap.set(key, {
        serviceDate: r.serviceDate,
        odometer: r.odometer,
        nextScheduleDate: r.nextScheduleDate,
      });
    }
  }

  const now = new Date();
  const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());

  const items: DetailedScheduleItem[] = [];
  for (const motor of motorcycles) {
    for (const srv of serviceTypes) {
      const latest = latestMap.get(`${motor.id}:${srv.id}`);

      if (!latest) {
        items.push({
          key: `${motor.id}-${srv.id}`,
          motorcycleId: motor.id,
          plateNumber: motor.plateNumber,
          motorName: motor.name,
          brand: motor.brand,
          year: motor.year,
          assignedArea: motor.assignedArea,
          currentOdometer: motor.odometer,
          serviceTypeId: srv.id,
          serviceTypeCode: srv.code,
          serviceTypeName: srv.name,
          intervalKm: srv.intervalKm,
          intervalDays: srv.intervalDays,
          lastServiceDate: null,
          lastServiceOdometer: null,
          nextServiceDate: null,
          nextTargetKm: null,
          daysRemaining: null,
          kmRemaining: null,
          scheduleStatus: 'Belum Ada Riwayat',
        });
        continue;
      }

      const nextDate = latest.nextScheduleDate
        ? new Date(latest.nextScheduleDate)
        : new Date(latest.serviceDate.getTime() + srv.intervalDays * 86_400_000);

      const nextUtc = Date.UTC(
        nextDate.getUTCFullYear(),
        nextDate.getUTCMonth(),
        nextDate.getUTCDate()
      );
      const daysRemaining = Math.round((nextUtc - todayUtc) / 86_400_000);
      const nextTargetKm = latest.odometer + srv.intervalKm;
      const kmRemaining = nextTargetKm - motor.odometer;

      let scheduleStatus: DetailedScheduleStatus = 'Aman';
      if (daysRemaining < 0 || kmRemaining <= 0) {
        scheduleStatus = 'Terlambat';
      } else if (daysRemaining <= leadDays || kmRemaining <= 300) {
        scheduleStatus = 'Segera Servis';
      }

      items.push({
        key: `${motor.id}-${srv.id}`,
        motorcycleId: motor.id,
        plateNumber: motor.plateNumber,
        motorName: motor.name,
        brand: motor.brand,
        year: motor.year,
        assignedArea: motor.assignedArea,
        currentOdometer: motor.odometer,
        serviceTypeId: srv.id,
        serviceTypeCode: srv.code,
        serviceTypeName: srv.name,
        intervalKm: srv.intervalKm,
        intervalDays: srv.intervalDays,
        lastServiceDate: latest.serviceDate.toISOString().split('T')[0],
        lastServiceOdometer: latest.odometer,
        nextServiceDate: nextDate.toISOString().split('T')[0],
        nextTargetKm,
        daysRemaining,
        kmRemaining,
        scheduleStatus,
      });
    }
  }

  items.sort((a, b) => {
    const pDiff = PRIORITY_ORDER[a.scheduleStatus] - PRIORITY_ORDER[b.scheduleStatus];
    if (pDiff !== 0) return pDiff;
    if (a.nextServiceDate && b.nextServiceDate) {
      return a.nextServiceDate.localeCompare(b.nextServiceDate);
    }
    return a.plateNumber.localeCompare(b.plateNumber);
  });

  // Compute unique motor counts by worst status across all service types
  const motorWorstStatus = new Map<number, DetailedScheduleStatus>();
  for (const item of items) {
    const prev = motorWorstStatus.get(item.motorcycleId);
    if (!prev || PRIORITY_ORDER[item.scheduleStatus] < PRIORITY_ORDER[prev]) {
      motorWorstStatus.set(item.motorcycleId, item.scheduleStatus);
    }
  }

  let overdueMotors = 0;
  let soonMotors = 0;
  for (const status of motorWorstStatus.values()) {
    if (status === 'Terlambat') overdueMotors++;
    else if (status === 'Segera Servis') soonMotors++;
  }

  return {
    items,
    totalActiveMotors: motorcycles.length,
    leadDays,
    overdueMotors,
    soonMotors,
  };
}
