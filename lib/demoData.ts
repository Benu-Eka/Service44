export type MotorStatus = 'Aktif' | 'Tidak Aktif';
export type ScheduleStatus = 'Aman' | 'Segera Servis' | 'Terlambat';
export type ServiceRecordStatus = 'Selesai' | 'Proses' | 'Menunggu Sparepart';
export type ServiceCategory = string;

export interface ServiceTypeMaster {
  id: string;
  code: string;
  name: string;
  intervalKm: number;
  intervalDays: number;
  defaultCost: number;
  description: string;
  status: 'Aktif' | 'Nonaktif';
  isDemo: true;
}

export const DEMO_SERVICE_TYPES: ServiceTypeMaster[] = [
  {
    id: 'ST-01',
    code: 'SRV-OLI',
    name: 'Ganti Oli',
    intervalKm: 2000,
    intervalDays: 60,
    defaultCost: 150000,
    description: 'Penggantian oli mesin dan pemeriksaan kebocoran serta oli gardan.',
    status: 'Aktif',
    isDemo: true,
  },
  {
    id: 'ST-02',
    code: 'SRV-BRK',
    name: 'Servis Berkala',
    intervalKm: 4000,
    intervalDays: 90,
    defaultCost: 325000,
    description: 'Perawatan rutin menyeluruh: oli, filter udara, busi, dan pengecekan sistem.',
    status: 'Aktif',
    isDemo: true,
  },
  {
    id: 'ST-03',
    code: 'SRV-CVT',
    name: 'Tune Up & CVT',
    intervalKm: 8000,
    intervalDays: 120,
    defaultCost: 525000,
    description: 'Pembersihan ruang CVT, cek v-belt, roller, dan penyetelan injeksi.',
    status: 'Aktif',
    isDemo: true,
  },
  {
    id: 'ST-04',
    code: 'SRV-REM',
    name: 'Perbaikan Rem',
    intervalKm: 6000,
    intervalDays: 120,
    defaultCost: 295000,
    description: 'Pengecekan dan penggantian kampas rem depan/belakang serta minyak rem.',
    status: 'Aktif',
    isDemo: true,
  },
  {
    id: 'ST-05',
    code: 'SRV-BAN',
    name: 'Ganti Ban',
    intervalKm: 15000,
    intervalDays: 365,
    defaultCost: 410000,
    description: 'Penggantian ban luar tubeless dan pemeriksaan pentil serta velg.',
    status: 'Aktif',
    isDemo: true,
  },
  {
    id: 'ST-06',
    code: 'SRV-ELK',
    name: 'Kelistrikan',
    intervalKm: 12000,
    intervalDays: 180,
    defaultCost: 375000,
    description: 'Pemeriksaan tegangan aki, spul pengisian, lampu, dan sistem starter.',
    status: 'Aktif',
    isDemo: true,
  },
];

export interface Motorcycle {
  id: string;
  plateNumber: string;
  name: string;
  brand: string;
  year: number;
  odometer: number;
  unitStatus: MotorStatus;
  serviceStatus: ScheduleStatus;
  nextServiceType: string;
  nextServiceDate: string;
  lastServiceDate: string;
  assignedArea: string;
  isDemo: true;
}

export interface ServiceRecord {
  id: string;
  date: string;
  plateNumber: string;
  motorName: string;
  serviceType: ServiceCategory;
  description: string;
  odometer: number;
  mechanic: string;
  workshop: string;
  cost: number;
  status: ServiceRecordStatus;
  nextScheduleDate: string;
  isDemo: true;
}

export interface MonthlyServiceCost {
  month: string;
  fullMonth: string;
  totalCost: number;
  motorCount: number;
  avgCost: number;
  isDemo: true;
}

export interface AppUser {
  id: string;
  name: string;
  email: string;
  role: 'Admin' | 'Kepala Mekanik' | 'Staff Operasional' | 'Teknisi';
  status: 'Aktif' | 'Nonaktif';
  lastActive: string;
  isDemo: true;
}

export interface DemoNotification {
  id: string;
  title: string;
  message: string;
  time: string;
  type: 'danger' | 'warning' | 'info';
  read: boolean;
}

export const DEMO_CURRENT_USER = {
  name: 'Administrator',
  role: 'Admin',
  email: 'admin@garasi44.id',
  initials: 'AD',
  isDemo: true as const,
};

export const DEMO_NOTIFICATIONS: DemoNotification[] = [
  {
    id: 'notif-1',
    title: '3 Unit Terlambat Servis',
    message: 'B 4403 GRS, B 4412 GRS, dan B 4429 GRS melewati jadwal servis berkala.',
    time: '15 menit lalu',
    type: 'danger',
    read: false,
  },
  {
    id: 'notif-2',
    title: '6 Unit Mendekati Jadwal',
    message: 'Jadwal servis berkala jatuh tempo dalam 3–7 hari ke depan.',
    time: '1 jam lalu',
    type: 'warning',
    read: false,
  },
  {
    id: 'notif-3',
    title: 'Laporan Servis November',
    message: '18 pekerjaan servis tercatat dengan total biaya Rp 6.840.000.',
    time: 'Hari ini, 09:00',
    type: 'info',
    read: true,
  },
];

export const DEMO_MONTHLY_COSTS: MonthlyServiceCost[] = [
  {
    month: 'Jun',
    fullMonth: 'Juni 2026',
    totalCost: 4850000,
    motorCount: 14,
    avgCost: 346429,
    isDemo: true,
  },
  {
    month: 'Jul',
    fullMonth: 'Juli 2026',
    totalCost: 5420000,
    motorCount: 16,
    avgCost: 338750,
    isDemo: true,
  },
  {
    month: 'Agu',
    fullMonth: 'Agustus 2026',
    totalCost: 4690000,
    motorCount: 13,
    avgCost: 360769,
    isDemo: true,
  },
  {
    month: 'Sep',
    fullMonth: 'September 2026',
    totalCost: 6150000,
    motorCount: 17,
    avgCost: 361765,
    isDemo: true,
  },
  {
    month: 'Okt',
    fullMonth: 'Oktober 2026',
    totalCost: 5280000,
    motorCount: 15,
    avgCost: 352000,
    isDemo: true,
  },
  {
    month: 'Nov',
    fullMonth: 'November 2026',
    totalCost: 6840000,
    motorCount: 18,
    avgCost: 380000,
    isDemo: true,
  },
];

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

const NEXT_SERVICE_TYPES = [
  'Servis Berkala & Ganti Oli',
  'Servis CVT & Kampas Rem',
  'Ganti Oli Mesin & Gardan',
  'Tune Up Injeksi',
  'Cek Rantai & Pengereman',
  'Penggantian Ban & Aki',
];

// Exact counts matching Dashboard KPIs:
// Total: 44 | Aktif: 40 | Tidak Aktif: 4
// Terlambat: 3 | Segera Servis: 6 | Aman: 35
const OVERDUE_INDICES = new Set([2, 11, 28]); // 3 units
const SOON_INDICES = new Set([0, 4, 9, 14, 21, 33]); // 6 units
const INACTIVE_INDICES = new Set([18, 25, 37, 42]); // 4 units

export const DEMO_MOTORCYCLES: Motorcycle[] = Array.from({ length: 44 }, (_, idx) => {
  const num = 4401 + idx;
  const model = MOTOR_MODELS[idx % MOTOR_MODELS.length];
  const isInactive = INACTIVE_INDICES.has(idx);

  let serviceStatus: ScheduleStatus = 'Aman';
  let nextServiceDate = `2026-12-${String(10 + (idx % 18)).padStart(2, '0')}`;
  let lastServiceDate = `2026-10-${String(12 + (idx % 16)).padStart(2, '0')}`;

  if (OVERDUE_INDICES.has(idx)) {
    serviceStatus = 'Terlambat';
    nextServiceDate = `2026-11-${String(18 + (idx % 6)).padStart(2, '0')}`;
    lastServiceDate = `2026-08-${String(15 + (idx % 10)).padStart(2, '0')}`;
  } else if (SOON_INDICES.has(idx)) {
    serviceStatus = 'Segera Servis';
    nextServiceDate = `2026-12-0${1 + (idx % 5)}`;
    lastServiceDate = `2026-09-${String(20 + (idx % 9)).padStart(2, '0')}`;
  }

  return {
    id: `MTR-${String(idx + 1).padStart(3, '0')}`,
    plateNumber: `B ${num} GRS`,
    name: model.name,
    brand: model.brand,
    year: 2021 + (idx % 5),
    odometer: 8400 + idx * 620,
    unitStatus: isInactive ? 'Tidak Aktif' : 'Aktif',
    serviceStatus,
    nextServiceType: NEXT_SERVICE_TYPES[idx % NEXT_SERVICE_TYPES.length],
    nextServiceDate,
    lastServiceDate,
    assignedArea: AREAS[idx % AREAS.length],
    isDemo: true,
  };
});

export const DEMO_SERVICE_RECORDS: ServiceRecord[] = [
  {
    id: 'SRV-2026-018',
    date: '2026-11-27',
    plateNumber: 'B 4408 GRS',
    motorName: 'Honda Beat Street',
    serviceType: 'Servis Berkala',
    description: 'Servis berkala 12.000 km, ganti oli mesin, bersihkan filter udara & throttle body.',
    odometer: 12740,
    mechanic: 'Budi Santoso',
    workshop: 'Bengkel Internal GARASI44',
    cost: 325000,
    status: 'Selesai',
    nextScheduleDate: '2027-02-27',
    isDemo: true,
  },
  {
    id: 'SRV-2026-017',
    date: '2026-11-26',
    plateNumber: 'B 4416 GRS',
    motorName: 'Honda Beat Street',
    serviceType: 'Ganti Ban',
    description: 'Penggantian ban belakang tubeless 90/90-14 dan pengecekan tekanan angin.',
    odometer: 17700,
    mechanic: 'Rizky Pratama',
    workshop: 'Bengkel Mitra Jaya Motor',
    cost: 410000,
    status: 'Proses',
    nextScheduleDate: '2027-01-26',
    isDemo: true,
  },
  {
    id: 'SRV-2026-016',
    date: '2026-11-25',
    plateNumber: 'B 4402 GRS',
    motorName: 'Honda Vario 160',
    serviceType: 'Tune Up & CVT',
    description: 'Pembersihan CVT, ganti roller set, v-belt, dan oli gardan.',
    odometer: 9020,
    mechanic: 'Budi Santoso',
    workshop: 'Bengkel Internal GARASI44',
    cost: 560000,
    status: 'Selesai',
    nextScheduleDate: '2027-02-25',
    isDemo: true,
  },
  {
    id: 'SRV-2026-015',
    date: '2026-11-24',
    plateNumber: 'B 4420 GRS',
    motorName: 'Yamaha Gear 125',
    serviceType: 'Perbaikan Rem',
    description: 'Ganti kampas rem depan & belakang, kuras minyak rem DOT 4.',
    odometer: 20180,
    mechanic: 'Andi Wijaya',
    workshop: 'Bengkel Internal GARASI44',
    cost: 295000,
    status: 'Menunggu Sparepart',
    nextScheduleDate: '2027-02-24',
    isDemo: true,
  },
  {
    id: 'SRV-2026-014',
    date: '2026-11-22',
    plateNumber: 'B 4405 GRS',
    motorName: 'Honda PCX 160',
    serviceType: 'Ganti Oli',
    description: 'Ganti oli mesin MPX2, oli transmisi, dan pemeriksaan aki.',
    odometer: 10880,
    mechanic: 'Rizky Pratama',
    workshop: 'AHASS Mitra Utama',
    cost: 245000,
    status: 'Selesai',
    nextScheduleDate: '2027-01-22',
    isDemo: true,
  },
  {
    id: 'SRV-2026-013',
    date: '2026-11-20',
    plateNumber: 'B 4411 GRS',
    motorName: 'Yamaha NMAX 155',
    serviceType: 'Servis Berkala',
    description: 'Servis rutin 15.000 km, ganti busi iridium, cek kelistrikan dan sensor.',
    odometer: 14600,
    mechanic: 'Budi Santoso',
    workshop: 'Bengkel Internal GARASI44',
    cost: 485000,
    status: 'Selesai',
    nextScheduleDate: '2027-02-20',
    isDemo: true,
  },
  {
    id: 'SRV-2026-012',
    date: '2026-11-18',
    plateNumber: 'B 4407 GRS',
    motorName: 'Honda Supra X 125',
    serviceType: 'Kelistrikan',
    description: 'Penggantian aki kering 12V 3.5Ah dan pengecekan spul pengisian.',
    odometer: 12120,
    mechanic: 'Andi Wijaya',
    workshop: 'Bengkel Internal GARASI44',
    cost: 375000,
    status: 'Selesai',
    nextScheduleDate: '2027-02-18',
    isDemo: true,
  },
  {
    id: 'SRV-2026-011',
    date: '2026-11-15',
    plateNumber: 'B 4414 GRS',
    motorName: 'Yamaha Aerox 155',
    serviceType: 'Tune Up & CVT',
    description: 'Servis CVT lengkap, ganti gemuk pulley, dan kalibrasi injeksi.',
    odometer: 16460,
    mechanic: 'Rizky Pratama',
    workshop: 'Yamaha Flagship Service',
    cost: 515000,
    status: 'Selesai',
    nextScheduleDate: '2027-02-15',
    isDemo: true,
  },
  {
    id: 'SRV-2026-010',
    date: '2026-11-12',
    plateNumber: 'B 4424 GRS',
    motorName: 'Suzuki Nex II',
    serviceType: 'Ganti Oli',
    description: 'Ganti oli mesin rutin dan penyetelan rem belakang.',
    odometer: 22660,
    mechanic: 'Andi Wijaya',
    workshop: 'Bengkel Internal GARASI44',
    cost: 185000,
    status: 'Selesai',
    nextScheduleDate: '2027-01-12',
    isDemo: true,
  },
  {
    id: 'SRV-2026-009',
    date: '2026-11-08',
    plateNumber: 'B 4431 GRS',
    motorName: 'Honda Supra X 125',
    serviceType: 'Perbaikan Rem',
    description: 'Ganti piringan cakram depan, kampas rem, dan rantai set.',
    odometer: 27000,
    mechanic: 'Budi Santoso',
    workshop: 'Bengkel Internal GARASI44',
    cost: 620000,
    status: 'Selesai',
    nextScheduleDate: '2027-02-08',
    isDemo: true,
  },
];

export const DEMO_USERS: AppUser[] = [
  {
    id: 'USR-01',
    name: 'Administrator',
    email: 'admin.demo@garasi44.id',
    role: 'Admin',
    status: 'Aktif',
    lastActive: 'Online sekarang',
    isDemo: true,
  },
  {
    id: 'USR-02',
    name: 'Budi Santoso',
    email: 'budi.mekanik@garasi44.id',
    role: 'Kepala Mekanik',
    status: 'Aktif',
    lastActive: '10 menit lalu',
    isDemo: true,
  },
  {
    id: 'USR-03',
    name: 'Siti Rahmawati',
    email: 'siti.ops@garasi44.id',
    role: 'Staff Operasional',
    status: 'Aktif',
    lastActive: '1 jam lalu',
    isDemo: true,
  },
  {
    id: 'USR-04',
    name: 'Rizky Pratama',
    email: 'rizky.teknisi@garasi44.id',
    role: 'Teknisi',
    status: 'Aktif',
    lastActive: 'Hari ini, 11:20',
    isDemo: true,
  },
  {
    id: 'USR-05',
    name: 'Andi Wijaya',
    email: 'andi.teknisi@garasi44.id',
    role: 'Teknisi',
    status: 'Nonaktif',
    lastActive: '3 hari lalu',
    isDemo: true,
  },
];
