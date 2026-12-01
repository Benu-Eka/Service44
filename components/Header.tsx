'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Bell,
  ChevronRight,
  Menu,
  Search,
  CheckCheck,
  AlertTriangle,
  Info,
  Clock,
  Bike,
  Wrench,
  LogOut,
} from 'lucide-react';
import { getNavItemByPath } from '@/lib/navigation';
import { useAuth } from '@/components/AuthContext';

interface HeaderProps {
  onOpenMobileMenu: () => void;
}

interface SearchMotorItem {
  id: number;
  plateNumber: string;
  name: string;
  assignedArea: string;
  serviceStatus: string;
  unitStatus: string;
  nextServiceDate: string | null;
}

interface SearchServiceItem {
  id: number;
  recordNumber: string;
  motorcycle?: { plateNumber: string; name: string };
  serviceType?: { name: string };
}

interface HeaderNotification {
  id: string;
  title: string;
  message: string;
  time: string;
  type: 'danger' | 'warning' | 'info';
  read: boolean;
}

export function Header({ onOpenMobileMenu }: HeaderProps) {
  const pathname = usePathname();
  const router = useRouter();
  const currentNav = getNavItemByPath(pathname);
  const { user, logout } = useAuth();

  const userInitials = useMemo(() => {
    if (!user?.name) return 'U';
    const parts = user.name.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }, [user]);

  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [motors, setMotors] = useState<SearchMotorItem[]>([]);
  const [services, setServices] = useState<SearchServiceItem[]>([]);
  const [notifications, setNotifications] = useState<HeaderNotification[]>([]);

  const searchRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);

  const unreadCount = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    let active = true;
    async function loadHeaderData() {
      try {
        const [motorsRes, servicesRes, dashRes] = await Promise.all([
          fetch('/api/motorcycles'),
          fetch('/api/services?pageSize=20'),
          fetch('/api/dashboard'),
        ]);
        if (!active) return;

        if (motorsRes.ok) {
          const mJson = await motorsRes.json();
          if (mJson.success && Array.isArray(mJson.data) && active) {
            setMotors(mJson.data);
          }
        }

        if (dashRes.ok) {
          const dJson = await dashRes.json();
          const attention: Array<{
            key: string;
            plateNumber: string;
            motorName: string;
            serviceTypeName: string;
            nextServiceDate: string | null;
            scheduleStatus: string;
          }> = dJson.success && Array.isArray(dJson.data?.attentionMotors)
            ? dJson.data.attentionMotors
            : [];

          if (active) {
            const builtNotifs: HeaderNotification[] = attention
              .filter(
                (i) => i.scheduleStatus === 'Terlambat' || i.scheduleStatus === 'Segera Servis'
              )
              .slice(0, 6)
              .map((item) => ({
                id: item.key,
                title:
                  item.scheduleStatus === 'Terlambat'
                    ? `Servis Terlambat · ${item.plateNumber}`
                    : `Segera Servis · ${item.plateNumber}`,
                message: `${item.motorName} — ${item.serviceTypeName}`,
                time: item.nextServiceDate || 'Segera jadwalkan',
                type: item.scheduleStatus === 'Terlambat' ? 'danger' : 'warning',
                read: false,
              }));
            setNotifications(builtNotifs);
          }
        }

        if (servicesRes.ok) {
          const sJson = await servicesRes.json();
          if (sJson.success && Array.isArray(sJson.data?.records) && active) {
            setServices(sJson.data.records);
          }
        }
      } catch (e) {
        console.warn('Header data fetch failed:', e);
      }
    }
    loadHeaderData();
    return () => {
      active = false;
    };
  }, [pathname]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchFocused(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return { motors: [], services: [] };
    const matchedMotors = motors
      .filter(
        (m) =>
          m.plateNumber.toLowerCase().includes(q) ||
          m.name.toLowerCase().includes(q) ||
          m.assignedArea.toLowerCase().includes(q)
      )
      .slice(0, 4);
    const matchedServices = services
      .filter(
        (s) =>
          (s.motorcycle?.plateNumber || '').toLowerCase().includes(q) ||
          (s.motorcycle?.name || '').toLowerCase().includes(q) ||
          (s.serviceType?.name || '').toLowerCase().includes(q)
      )
      .slice(0, 3);
    return { motors: matchedMotors, services: matchedServices };
  }, [searchQuery, motors, services]);

  const markAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const handleNotificationClick = (id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    setNotifOpen(false);
    router.push('/jadwal-servis');
  };

  return (
    <header className="sticky top-0 z-30 border-b border-neutral-200 bg-[#FDFDFD]/95 backdrop-blur-sm">
      <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6">
        {/* Left: Mobile button + Page Title & Breadcrumb */}
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-neutral-200 bg-[#FDFDFD] text-neutral-600 transition-colors hover:bg-[#F5F5F5] hover:text-[#171717] lg:hidden"
            aria-label="Buka menu navigasi"
          >
            <Menu className="h-5 w-5" />
          </button>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="truncate text-base font-semibold text-[#171717] sm:text-lg">
                {currentNav.label}
              </h1>
            </div>
            <nav className="hidden items-center gap-1 text-xs text-neutral-500 sm:flex" aria-label="Breadcrumb">
              <Link href="/" className="font-medium hover:text-[#C00303]">
                GARASI44
              </Link>
              <ChevronRight className="h-3.5 w-3.5 text-neutral-400" />
              <span className="truncate font-medium text-[#171717]">{currentNav.label}</span>
            </nav>
          </div>
        </div>

        {/* Right: Search + Notifications + User Profile */}
        <div className="flex items-center gap-2.5 sm:gap-4">
          {/* Global Search */}
          <div ref={searchRef} className="relative hidden md:block">
            <div className="relative flex items-center">
              <Search className="pointer-events-none absolute left-3 h-4 w-4 text-slate-400" />
              <input
                type="search"
                value={searchQuery}
                onFocus={() => setSearchFocused(true)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSearchFocused(true);
                }}
                placeholder="Cari nopol, motor, atau servis..."
                className="h-9 w-56 rounded-lg border border-neutral-200 bg-[#F5F5F5] pl-9 pr-3 text-sm text-[#171717] placeholder:text-neutral-400 focus:border-[#C00303] focus:bg-[#FDFDFD] focus:outline-none lg:w-72"
              />
            </div>

            {searchFocused && searchQuery.trim().length > 0 && (
              <div className="absolute right-0 mt-2 w-80 rounded-xl border border-slate-200 bg-white p-2 shadow-lg">
                <div className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Hasil Pencarian Cepat
                </div>
                {searchResults.motors.length === 0 && searchResults.services.length === 0 ? (
                  <p className="px-3 py-4 text-center text-xs text-slate-500">
                    Tidak ada hasil untuk &ldquo;{searchQuery}&rdquo;.
                  </p>
                ) : (
                  <div className="mt-1 space-y-1">
                    {searchResults.motors.map((motor) => (
                      <Link
                        key={motor.id}
                        href="/master-motor"
                        onClick={() => {
                          setSearchFocused(false);
                          setSearchQuery('');
                        }}
                        className="flex items-center justify-between rounded-lg px-2.5 py-2 text-xs hover:bg-slate-50"
                      >
                        <div className="flex items-center gap-2.5">
                          <Bike className="h-4 w-4 text-[#C00303]" />
                          <div>
                            <p className="font-semibold text-slate-800">{motor.plateNumber}</p>
                            <p className="text-[11px] text-slate-500">{motor.name}</p>
                          </div>
                        </div>
                        <span className="text-[11px] font-medium text-slate-500">Master Motor</span>
                      </Link>
                    ))}
                    {searchResults.services.map((srv) => (
                      <Link
                        key={srv.id}
                        href="/riwayat-servis"
                        onClick={() => {
                          setSearchFocused(false);
                          setSearchQuery('');
                        }}
                        className="flex items-center justify-between rounded-lg px-2.5 py-2 text-xs hover:bg-slate-50"
                      >
                        <div className="flex items-center gap-2.5">
                          <Wrench className="h-4 w-4 text-emerald-600" />
                          <div>
                            <p className="font-semibold text-slate-800">
                              {srv.motorcycle?.plateNumber || '-'} · {srv.serviceType?.name || 'Servis'}
                            </p>
                            <p className="text-[11px] text-slate-500">{srv.motorcycle?.name || '-'}</p>
                          </div>
                        </div>
                        <span className="text-[11px] font-medium text-slate-500">Riwayat</span>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Notification Bell */}
          <div ref={notifRef} className="relative">
            <button
              type="button"
              onClick={() => setNotifOpen((prev) => !prev)}
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900"
              aria-label="Notifikasi"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#C00303] px-1 text-[10px] font-bold text-[#FDFDFD]">
                  {unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-2 w-80 rounded-xl border border-slate-200 bg-white shadow-xl sm:w-96">
                <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">Notifikasi Armada</p>
                    <p className="text-[11px] text-slate-500">Ringkasan pengingat servis</p>
                  </div>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={markAllRead}
                      className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-[#C00303] hover:bg-red-50"
                    >
                      <CheckCheck className="h-3.5 w-3.5" />
                      Tandai dibaca
                    </button>
                  )}
                </div>
                <div className="max-h-72 divide-y divide-slate-100 overflow-y-auto">
                  {notifications.length === 0 ? (
                    <p className="px-4 py-6 text-center text-xs text-slate-500">
                      Semua jadwal servis armada dalam kondisi aman.
                    </p>
                  ) : (
                    notifications.map((notif) => (
                      <button
                        key={notif.id}
                        type="button"
                        onClick={() => handleNotificationClick(notif.id)}
                        className={`flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-slate-50 ${
                          !notif.read ? 'bg-blue-50/40' : ''
                        }`}
                      >
                        <span
                          className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                            notif.type === 'danger'
                              ? 'bg-rose-100 text-rose-600'
                              : notif.type === 'warning'
                                ? 'bg-amber-100 text-amber-600'
                                : 'bg-blue-100 text-blue-600'
                          }`}
                        >
                          {notif.type === 'danger' ? (
                            <AlertTriangle className="h-3.5 w-3.5" />
                          ) : notif.type === 'warning' ? (
                            <Clock className="h-3.5 w-3.5" />
                          ) : (
                            <Info className="h-3.5 w-3.5" />
                          )}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-semibold text-slate-900">{notif.title}</p>
                          <p className="mt-0.5 text-xs text-slate-600">{notif.message}</p>
                          <p className="mt-1 text-[11px] text-slate-400">{notif.time}</p>
                        </div>
                      </button>
                    ))
                  )}
                </div>
                <div className="border-t border-slate-100 px-4 py-2.5 text-center">
                  <Link
                    href="/jadwal-servis"
                    onClick={() => setNotifOpen(false)}
                    className="text-xs font-medium text-[#C00303] hover:text-[#9E0202]"
                  >
                    Lihat semua jadwal servis &rarr;
                  </Link>
                </div>
              </div>
            )}
          </div>

          {/* User Profile & Logout */}
          <div className="flex items-center gap-2.5 border-l border-neutral-200 pl-2.5 sm:pl-4">
            <div className="g44-btn-gradient flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold text-[#FDFDFD] ring-2 ring-red-100">
              {userInitials}
            </div>
            <div className="hidden text-left sm:block">
              <p className="text-sm font-semibold leading-tight text-[#171717]">
                {user?.name || 'Pengguna'}
              </p>
              <span
                className={`mt-0.5 inline-flex items-center rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                  user?.role === 'Super Admin'
                    ? 'bg-red-50 text-[#C00303]'
                    : user?.role === 'Admin Operasional'
                      ? 'bg-[#F5F5F5] text-[#171717]'
                      : 'bg-amber-50 text-amber-800'
                }`}
              >
                {user?.role === 'Mekanik' ? 'Mekanik (Only View)' : user?.role || 'Memuat...'}
              </span>
            </div>
            <button
              type="button"
              onClick={() => logout()}
              title="Keluar dari sistem"
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-neutral-200 bg-[#FDFDFD] px-2.5 text-xs font-medium text-neutral-600 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-[#C00303]"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Keluar</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
