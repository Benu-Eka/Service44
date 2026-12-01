import type { LucideIcon } from 'lucide-react';
import {
  LayoutDashboard,
  Bike,
  ListChecks,
  Wrench,
  History,
  CalendarClock,
  BarChart3,
  Users,
  Settings,
} from 'lucide-react';

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  section: 'main' | 'bottom';
  description: string;
}

export const NAV_ITEMS: NavItem[] = [
  {
    label: 'Dashboard',
    href: '/',
    icon: LayoutDashboard,
    section: 'main',
    description: 'Ringkasan kondisi armada dan operasional servis.',
  },
  {
    label: 'Master Motor',
    href: '/master-motor',
    icon: Bike,
    section: 'main',
    description: 'Daftar unit sepeda motor armada operasional.',
  },
  {
    label: 'Master Servis',
    href: '/master-servis',
    icon: ListChecks,
    section: 'main',
    description: 'Atur pilihan jenis servis dan interval perawatan per jenis.',
  },
  {
    label: 'Input Servis',
    href: '/input-servis',
    icon: Wrench,
    section: 'main',
    description: 'Pencatatan pekerjaan servis dan perawatan armada.',
  },
  {
    label: 'Riwayat Servis',
    href: '/riwayat-servis',
    icon: History,
    section: 'main',
    description: 'Arsip lengkap histori servis dan biaya perawatan.',
  },
  {
    label: 'Jadwal Servis',
    href: '/jadwal-servis',
    icon: CalendarClock,
    section: 'main',
    description: 'Pemantauan jadwal servis berkala dan unit prioritas.',
  },
  {
    label: 'Laporan',
    href: '/laporan',
    icon: BarChart3,
    section: 'main',
    description: 'Ringkasan biaya servis bulanan dan analisis armada.',
  },
  {
    label: 'Manajemen Pengguna',
    href: '/pengguna',
    icon: Users,
    section: 'bottom',
    description: 'Kelola akun operator, mekanik, dan hak akses.',
  },
  {
    label: 'Pengaturan',
    href: '/pengaturan',
    icon: Settings,
    section: 'bottom',
    description: 'Konfigurasi parameter aplikasi dan pengingat servis.',
  },
];

export function getNavItemByPath(pathname: string): NavItem {
  const exact = NAV_ITEMS.find((item) => item.href === pathname);
  if (exact) return exact;
  const prefix = NAV_ITEMS.find((item) => item.href !== '/' && pathname.startsWith(item.href));
  return prefix ?? NAV_ITEMS[0];
}
