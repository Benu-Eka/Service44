'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertOctagon,
  CalendarClock,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  FileSpreadsheet,
  HelpCircle,
  Search,
  Wrench,
} from 'lucide-react';
import { formatDateID, formatNumber } from '@/lib/formatters';
import { StatusBadge } from '@/components/StatusBadge';
import { StatCard } from '@/components/StatCard';
import { exportToExcel } from '@/lib/excelExport';
import { useAuth } from '@/components/AuthContext';
import { useServiceMaster } from '@/components/ServiceMasterContext';

type DetailedScheduleStatus =
  | 'Terlambat'
  | 'Segera Servis'
  | 'Aman'
  | 'Belum Ada Riwayat';

interface ScheduleItem {
  key: string;
  motorcycleId: number;
  plateNumber: string;
  motorName: string;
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

const PAGE_SIZE = 15;

function formatRemainingText(days: number | null): string {
  if (days === null) return '-';
  if (days < 0) return `Terlambat ${Math.abs(days)} hari`;
  if (days === 0) return 'Jatuh tempo hari ini';
  return `${days} hari lagi`;
}

export default function JadwalServisPage() {
  const { canEditOperational } = useAuth();
  const { activeServiceTypes } = useServiceMaster();

  const [items, setItems] = useState<ScheduleItem[]>([]);
  const [totalMotors, setTotalMotors] = useState(0);
  const [leadDays, setLeadDays] = useState(7);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [serviceTypeFilter, setServiceTypeFilter] = useState<string>('Semua');
  const [statusFilter, setStatusFilter] = useState<'Semua' | DetailedScheduleStatus>('Semua');
  const [page, setPage] = useState(1);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch('/api/schedules');
        if (res.ok) {
          const json = await res.json();
          if (json.success && json.data) {
            setItems(json.data.items ?? []);
            setTotalMotors(json.data.totalMotors ?? 0);
            setLeadDays(json.data.leadDays ?? 7);
          }
        }
      } catch (e) {
        console.warn('Failed to load schedules from API:', e);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const counts = useMemo(() => {
    const scoped =
      serviceTypeFilter === 'Semua'
        ? items
        : items.filter((i) => i.serviceTypeName === serviceTypeFilter);
    return {
      terlambat: scoped.filter((i) => i.scheduleStatus === 'Terlambat').length,
      segera: scoped.filter((i) => i.scheduleStatus === 'Segera Servis').length,
      aman: scoped.filter((i) => i.scheduleStatus === 'Aman').length,
      belum: scoped.filter((i) => i.scheduleStatus === 'Belum Ada Riwayat').length,
    };
  }, [items, serviceTypeFilter]);

  const filteredList = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      const matchSearch =
        !q ||
        item.plateNumber.toLowerCase().includes(q) ||
        item.motorName.toLowerCase().includes(q) ||
        item.serviceTypeName.toLowerCase().includes(q) ||
        item.assignedArea.toLowerCase().includes(q);
      const matchService =
        serviceTypeFilter === 'Semua' || item.serviceTypeName === serviceTypeFilter;
      const matchStatus =
        statusFilter === 'Semua' || item.scheduleStatus === statusFilter;
      return matchSearch && matchService && matchStatus;
    });
  }, [items, search, serviceTypeFilter, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredList.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedList = filteredList.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-2xl font-bold tracking-tight text-[#171717]">
              Jadwal Servis Per Jenis
            </h2>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            Pemantauan jadwal terperinci untuk {totalMotors} motor aktif &times;{' '}
            {activeServiceTypes.length} jenis servis (pengingat H-{leadDays} hari).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={filteredList.length === 0}
            onClick={() =>
              exportToExcel('jadwal-servis-per-jenis-garasi44.xlsx', [
                {
                  name: 'Jadwal Per Jenis Servis',
                  rows: filteredList.map((i) => ({
                    'Nomor Polisi': i.plateNumber,
                    'Nama Motor': i.motorName,
                    'Odometer Kini (km)': i.currentOdometer,
                    'Jenis Servis': i.serviceTypeName,
                    'Interval KM': i.intervalKm,
                    'Interval Hari': i.intervalDays,
                    'Servis Terakhir': i.lastServiceDate || 'Belum tercatat',
                    'Odometer Terakhir (km)': i.lastServiceOdometer ?? '-',
                    'Jadwal Berikutnya': i.nextServiceDate || '-',
                    'Target KM Berikutnya': i.nextTargetKm ?? '-',
                    'Sisa Waktu': formatRemainingText(i.daysRemaining),
                    Status: i.scheduleStatus,
                  })),
                },
              ])
            }
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-neutral-200 bg-[#FDFDFD] px-3.5 py-2 text-xs font-semibold text-[#171717] shadow-sm hover:border-red-200 hover:bg-red-50 hover:text-[#C00303] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <FileSpreadsheet className="h-4 w-4" />
            Export Excel
          </button>
          {canEditOperational && (
            <Link
              href="/input-servis"
              className="g44-btn-gradient inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold text-white shadow-sm"
            >
              <Wrench className="h-4 w-4" />
              Catat Servis
            </Link>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Terlambat"
          value={`${counts.terlambat} jadwal`}
          caption="Melewati batas hari / km"
          icon={AlertOctagon}
          tone="red"
        />
        <StatCard
          title="Segera Servis"
          value={`${counts.segera} jadwal`}
          caption={`Jatuh tempo dalam ${leadDays} hari`}
          icon={Clock3}
          tone="yellow"
        />
        <StatCard
          title="Jadwal Aman"
          value={`${counts.aman} jadwal`}
          caption="Masih dalam rentang aman"
          icon={CheckCircle2}
          tone="green"
        />
        <StatCard
          title="Belum Ada Riwayat"
          value={`${counts.belum} jadwal`}
          caption="Belum pernah dicatat servis ini"
          icon={HelpCircle}
          tone="slate"
        />
      </div>

      <section className="rounded-xl border border-neutral-200 bg-[#FDFDFD] p-5 shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-100 pb-4">
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 sm:max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Cari nopol, motor, atau jenis servis..."
                className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-xs text-slate-800 placeholder:text-slate-400 focus:border-[#C00303] focus:bg-white focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-2">
              <CalendarClock className="h-4 w-4 shrink-0 text-slate-400" />
              <select
                value={serviceTypeFilter}
                onChange={(e) => {
                  setServiceTypeFilter(e.target.value);
                  setPage(1);
                }}
                aria-label="Filter jenis servis"
                className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 focus:border-[#C00303] focus:outline-none"
              >
                <option value="Semua">Semua Jenis Servis</option>
                {activeServiceTypes.map((srv) => (
                  <option key={srv.id} value={srv.name}>
                    {srv.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(['Semua', 'Terlambat', 'Segera Servis', 'Aman', 'Belum Ada Riwayat'] as const).map(
              (status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => {
                    setStatusFilter(status);
                    setPage(1);
                  }}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                    statusFilter === status
                      ? 'bg-[#C00303] text-[#FDFDFD]'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
                  }`}
                >
                  {status}
                </button>
              )
            )}
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[860px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <th className="rounded-l-lg px-3 py-3">Unit Motor</th>
                <th className="px-3 py-3">Jenis Servis</th>
                <th className="px-3 py-3">Servis Terakhir</th>
                <th className="px-3 py-3">Jadwal Berikutnya</th>
                <th className="px-3 py-3">Status</th>
                <th className="rounded-r-lg px-3 py-3 text-right">Tindakan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-3 py-10 text-center text-xs text-slate-500">
                    Memuat rincian jadwal servis per jenis...
                  </td>
                </tr>
              ) : pagedList.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-3 py-10 text-center text-xs text-slate-500">
                    Tidak ada jadwal servis yang sesuai dengan kriteria filter.
                  </td>
                </tr>
              ) : (
                pagedList.map((item) => (
                  <tr key={item.key} className="transition-colors hover:bg-slate-50/70">
                    <td className="px-3 py-3">
                      <p className="text-xs font-semibold text-[#171717]">{item.plateNumber}</p>
                      <p className="text-[11px] text-slate-500">
                        {item.motorName} · {formatNumber(item.currentOdometer)} km
                      </p>
                    </td>
                    <td className="px-3 py-3">
                      <p className="text-xs font-semibold text-slate-800">{item.serviceTypeName}</p>
                      <p className="text-[11px] text-slate-500">
                        Interval {formatNumber(item.intervalKm)} km / {item.intervalDays} hari
                      </p>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-xs text-slate-600">
                      {item.lastServiceDate ? (
                        <div>
                          <p className="font-medium text-slate-800">
                            {formatDateID(item.lastServiceDate)}
                          </p>
                          <p className="text-[11px] text-slate-400">
                            Odo {formatNumber(item.lastServiceOdometer ?? 0)} km
                          </p>
                        </div>
                      ) : (
                        <span className="text-slate-400">Belum tercatat</span>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-xs">
                      {item.nextServiceDate ? (
                        <div>
                          <p className="font-semibold text-[#171717]">
                            {formatDateID(item.nextServiceDate)}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {formatRemainingText(item.daysRemaining)} · Target{' '}
                            {formatNumber(item.nextTargetKm ?? 0)} km
                          </p>
                        </div>
                      ) : (
                        <span className="text-slate-400">Menunggu servis pertama</span>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3">
                      <StatusBadge label={item.scheduleStatus} />
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-right">
                      {canEditOperational ? (
                        <Link
                          href={`/input-servis?motorId=${item.motorcycleId}&serviceTypeId=${item.serviceTypeId}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:border-red-200 hover:bg-red-50 hover:text-[#C00303]"
                        >
                          <Wrench className="h-3 w-3" />
                          Catat Servis
                        </Link>
                      ) : (
                        <span className="text-[11px] font-medium text-slate-400">Hanya Lihat</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="mt-4 flex flex-col items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500 sm:flex-row">
          <span>
            Halaman <strong className="text-slate-800">{safePage}</strong> dari{' '}
            <strong className="text-slate-800">{totalPages}</strong> ({filteredList.length} jadwal)
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Sebelumnya
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45"
            >
              Berikutnya
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
