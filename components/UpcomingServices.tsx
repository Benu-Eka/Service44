'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import {
  type Motorcycle,
  type ScheduleStatus,
} from '@/lib/demoData';
import { formatDateID } from '@/lib/formatters';
import { StatusBadge } from '@/components/StatusBadge';

interface UpcomingServicesProps {
  motorcycles?: Motorcycle[];
  limit?: number;
}

const PRIORITY_ORDER: Record<ScheduleStatus, number> = {
  Terlambat: 0,
  'Segera Servis': 1,
  Aman: 2,
};

export function UpcomingServices({
  motorcycles = [],
  limit = 7,
}: UpcomingServicesProps) {
  const [filter, setFilter] = useState<'Semua' | ScheduleStatus>('Semua');

  const sortedItems = useMemo(() => {
    const activeFleet = motorcycles.filter((m) => m.unitStatus === 'Aktif');
    const filtered =
      filter === 'Semua'
        ? activeFleet
        : activeFleet.filter((m) => m.serviceStatus === filter);

    return [...filtered]
      .sort((a, b) => {
        const pDiff = PRIORITY_ORDER[a.serviceStatus] - PRIORITY_ORDER[b.serviceStatus];
        if (pDiff !== 0) return pDiff;
        return a.nextServiceDate.localeCompare(b.nextServiceDate);
      })
      .slice(0, limit);
  }, [motorcycles, filter, limit]);

  return (
    <section className="rounded-xl border border-neutral-200 bg-[#FDFDFD] p-5 shadow-sm">
      <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-base font-semibold text-[#171717]">Perlu Perhatian</h2>
          </div>
          <p className="mt-0.5 text-xs text-slate-500">
            Prioritas jadwal servis armada berdasarkan tingkat urgensi.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(['Semua', 'Terlambat', 'Segera Servis', 'Aman'] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setFilter(status)}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                filter === status
                  ? 'bg-[#C00303] text-[#FDFDFD]'
                  : 'bg-[#F5F5F5] text-neutral-600 hover:bg-neutral-200/70'
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[640px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <th className="rounded-l-lg px-3 py-3">Nomor Polisi</th>
              <th className="px-3 py-3">Nama Motor</th>
              <th className="px-3 py-3">Servis Berikutnya</th>
              <th className="px-3 py-3">Jadwal</th>
              <th className="rounded-r-lg px-3 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {sortedItems.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-3 py-8 text-center text-xs text-slate-500">
                  Tidak ada unit armada yang membutuhkan perhatian servis saat ini.
                </td>
              </tr>
            ) : (
              sortedItems.map((motor) => (
                <tr key={motor.id} className="transition-colors hover:bg-slate-50/70">
                  <td className="whitespace-nowrap px-3 py-3 text-xs font-semibold text-[#171717]">
                    {motor.plateNumber}
                  </td>
                  <td className="px-3 py-3 text-xs text-slate-700">{motor.name}</td>
                  <td className="px-3 py-3 text-xs text-slate-700">{motor.nextServiceType}</td>
                  <td className="whitespace-nowrap px-3 py-3 text-xs font-medium text-slate-600">
                    {formatDateID(motor.nextServiceDate)}
                  </td>
                  <td className="whitespace-nowrap px-3 py-3">
                    <StatusBadge label={motor.serviceStatus} />
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
        <span className="text-xs text-slate-500">
          Menampilkan {sortedItems.length} unit prioritas armada aktif
        </span>
        <Link
          href="/jadwal-servis"
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#C00303] hover:text-[#9E0202]"
        >
          Kelola Semua Jadwal
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </section>
  );
}
