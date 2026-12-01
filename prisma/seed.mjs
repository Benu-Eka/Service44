import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const MOTOR_MODELS = [
  { name: 'Honda Beat Street', brand: 'Honda' },
  { name: 'Honda Vario 160', brand: 'Honda' },
  { name: 'Yamaha NMAX 155', brand: 'Yamaha' },
  { name: 'Yamaha Gear 125', brand: 'Yamaha' },
  { name: 'Honda PCX 160', brand: 'Honda' },
  { name: 'Yamaha Aerox 155', brand: 'Yamaha' },
  { name: 'Honda Supra X 125', brand: 'Honda' },
  { name: 'Suzuki Nex II', brand: 'Suzuki' },
];

const AREAS = [
  'Operasional Pusat',
  'Kurir Jakarta Selatan',
  'Kurir Jakarta Barat',
  'Kurir Jakarta Timur',
  'Logistik Bekasi',
  'Patroli Lapangan',
];

const OVERDUE_INDICES = new Set([2, 11, 28]);
const SOON_INDICES = new Set([0, 4, 9, 14, 21, 33]);
const INACTIVE_INDICES = new Set([18, 25, 37, 42]);

async function run() {
  console.log('Seeding motorcycles...');
  const motorMap = new Map();

  for (let i = 0; i < 44; i++) {
    const num = 4401 + i;
    const model = MOTOR_MODELS[i % MOTOR_MODELS.length];
    const isInactive = INACTIVE_INDICES.has(i);

    let serviceStatus = 'Aman';
    let nextDate = `2026-12-${String(10 + (i % 18)).padStart(2, '0')}`;
    let lastDate = `2026-10-${String(12 + (i % 16)).padStart(2, '0')}`;

    if (OVERDUE_INDICES.has(i)) {
      serviceStatus = 'Terlambat';
      nextDate = `2026-11-${String(18 + (i % 6)).padStart(2, '0')}`;
      lastDate = `2026-08-${String(15 + (i % 10)).padStart(2, '0')}`;
    } else if (SOON_INDICES.has(i)) {
      serviceStatus = 'Segera_Servis';
      nextDate = `2026-12-0${1 + (i % 5)}`;
      lastDate = `2026-09-${String(20 + (i % 9)).padStart(2, '0')}`;
    }

    const created = await prisma.motorcycle.create({
      data: {
        plateNumber: `B ${num} GRS`,
        name: model.name,
        brand: model.brand,
        year: 2021 + (i % 5),
        odometer: 8400 + i * 620,
        unitStatus: isInactive ? 'Tidak_Aktif' : 'Aktif',
        assignedArea: AREAS[i % AREAS.length],
        serviceStatus,
        lastServiceDate: new Date(lastDate),
        nextServiceDate: new Date(nextDate),
      },
    });

    motorMap.set(created.plateNumber, created.id);
  }

  console.log('Seeding initial service records...');
  const srvTypes = await prisma.serviceType.findMany();
  const typeMap = new Map(srvTypes.map(s => [s.name, s.id]));
  const defaultUser = await prisma.user.findFirst();

  const demoServices = [
    { date: '2026-11-27', plate: 'B 4408 GRS', type: 'Servis Berkala', odo: 12740, mech: 'Budi Santoso', cost: 325000, status: 'Selesai' },
    { date: '2026-11-26', plate: 'B 4416 GRS', type: 'Ganti Ban', odo: 17700, mech: 'Rizky Pratama', cost: 410000, status: 'Proses' },
    { date: '2026-11-25', plate: 'B 4402 GRS', type: 'Tune Up & CVT', odo: 9020, mech: 'Budi Santoso', cost: 560000, status: 'Selesai' },
    { date: '2026-11-24', plate: 'B 4420 GRS', type: 'Perbaikan Rem', odo: 20180, mech: 'Andi Wijaya', cost: 295000, status: 'Menunggu_Sparepart' },
    { date: '2026-11-22', plate: 'B 4405 GRS', type: 'Ganti Oli', odo: 10880, mech: 'Rizky Pratama', cost: 245000, status: 'Selesai' },
    { date: '2026-11-20', plate: 'B 4411 GRS', type: 'Servis Berkala', odo: 14600, mech: 'Budi Santoso', cost: 485000, status: 'Selesai' },
    { date: '2026-11-18', plate: 'B 4407 GRS', type: 'Kelistrikan', odo: 12120, mech: 'Andi Wijaya', cost: 375000, status: 'Selesai' },
    { date: '2026-11-15', plate: 'B 4414 GRS', type: 'Tune Up & CVT', odo: 16460, mech: 'Rizky Pratama', cost: 515000, status: 'Selesai' },
  ];

  for (let i = 0; i < demoServices.length; i++) {
    const s = demoServices[i];
    const mId = motorMap.get(s.plate);
    const typeId = typeMap.get(s.type) || srvTypes[0].id;
    if (mId) {
      await prisma.serviceRecord.create({
        data: {
          recordNumber: `SRV-2026-${String(i + 1).padStart(3, '0')}`,
          motorcycleId: mId,
          serviceTypeId: typeId,
          serviceDate: new Date(s.date),
          odometer: s.odo,
          mechanic: s.mech,
          workshop: 'Bengkel Internal GARASI44',
          cost: s.cost,
          status: s.status,
          description: `Servis ${s.type} rutin dan pengecekan part`,
          nextScheduleDate: new Date('2027-02-28'),
          recordedBy: defaultUser?.id,
        },
      });
    }
  }

  console.log('Seeding completed successfully!');
}

run().catch(console.error).finally(() => prisma.$disconnect());
