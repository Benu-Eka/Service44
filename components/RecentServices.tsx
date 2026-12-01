'use client';

import React, { useMemo, useState } from 'react';
import { Calendar, ChevronLeft, ChevronRight, Eye, Pencil, Search, Trash2, Wrench } from 'lucide-react';
import { type ServiceRecord } from '@/lib/demoData';
import { formatDateID, formatNumber, formatRupiah } from '@/lib/formatters';
import { StatusBadge } from '@/components/StatusBadge';
import { Modal } from '@/components/Modal';

interface RecentServicesProps {
  records?: ServiceRecord[];
  pageSize?: number;
  title?: string;
  onEditRecord?: (record: ServiceRecord) => void;
  onDeleteRecord?: (record: ServiceRecord) => Promise<void> | void;
}

export function RecentServices({
  records = [],
  pageSize = 5,
  title = 'Aktivitas Servis Terbaru',
  onEditRecord,
  onDeleteRecord,
}: RecentServicesProps) {
  const [search, setSearch] = useState('');
  const [selectedDate, setSelectedDate] = useState('');
  const [page, setPage] = useState(1);
  const [detailItem, setDetailItem] = useState<ServiceRecord | null>(null);
  const [deleting, setDeleting] = useState(false);

  const filteredRecords = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((item) => {
      const matchesSearch =
        !q ||
        item.plateNumber.toLowerCase().includes(q) ||
        item.motorName.toLowerCase().includes(q) ||
        item.serviceType.toLowerCase().includes(q) ||
        item.status.toLowerCase().includes(q);
      const matchesDate = !selectedDate || item.date === selectedDate;
      return matchesSearch && matchesDate;
    });
  }, [records, search, selectedDate]);

  const totalPages = Math.max(1, Math.ceil(filteredRecords.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedRecords = filteredRecords.slice((safePage - 1) * pageSize, safePage * pageSize);

  return (
    <section className="rounded-xl border border-neutral-200 bg-[#FDFDFD] p-5 shadow-sm">
      <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-base font-semibold text-[#171717]">{title}</h2>
          </div>
          <p className="mt-0.5 text-xs text-slate-500">
            Menampilkan {filteredRecords.length} catatan pekerjaan servis armada.
          </p>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Cari nopol / motor / jenis..."
              className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-xs text-slate-800 placeholder:text-slate-400 focus:border-[#C00303] focus:bg-white focus:outline-none sm:w-52"
            />
          </div>

          <div className="relative flex items-center gap-1.5">
            <div className="relative flex-1 sm:flex-initial">
              <Calendar className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => {
                  setSelectedDate(e.target.value);
                  setPage(1);
                }}
                aria-label="Filter tanggal servis"
                className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-2.5 text-xs text-slate-700 focus:border-[#C00303] focus:bg-white focus:outline-none sm:w-40"
              />
            </div>
            {selectedDate && (
              <button
                type="button"
                onClick={() => {
                  setSelectedDate('');
                  setPage(1);
                }}
                className="h-9 rounded-lg border border-slate-200 px-2.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
              >
                Reset
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Responsive Table */}
      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[700px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <th className="rounded-l-lg px-3 py-3">Tanggal</th>
              <th className="px-3 py-3">Nomor Polisi</th>
              <th className="px-3 py-3">Motor</th>
              <th className="px-3 py-3">Jenis Servis</th>
              <th className="px-3 py-3">Biaya</th>
              <th className="px-3 py-3">Status</th>
              <th className="rounded-r-lg px-3 py-3 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {pagedRecords.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-3 py-10 text-center text-xs text-slate-500">
                  {records.length === 0
                    ? 'Belum ada riwayat pekerjaan servis tercatat.'
                    : 'Tidak ada data servis yang sesuai dengan filter pencarian.'}
                </td>
              </tr>
            ) : (
              pagedRecords.map((item) => (
                <tr key={item.id} className="transition-colors hover:bg-slate-50/70">
                  <td className="whitespace-nowrap px-3 py-3 text-xs font-medium text-slate-600">
                    {formatDateID(item.date)}
                  </td>
                  <td className="whitespace-nowrap px-3 py-3 text-xs font-semibold text-[#171717]">
                    {item.plateNumber}
                  </td>
                  <td className="px-3 py-3 text-xs text-slate-700">{item.motorName}</td>
                  <td className="px-3 py-3 text-xs text-slate-700">{item.serviceType}</td>
                  <td className="whitespace-nowrap px-3 py-3 text-xs font-semibold text-[#171717]">
                    {formatRupiah(item.cost)}
                  </td>
                  <td className="whitespace-nowrap px-3 py-3">
                    <StatusBadge label={item.status} />
                  </td>
                  <td className="whitespace-nowrap px-3 py-3 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      {onEditRecord && (
                        <button
                          type="button"
                          onClick={() => onEditRecord(item)}
                          className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 bg-[#FDFDFD] px-2.5 py-1.5 text-xs font-medium text-[#171717] transition-colors hover:border-red-200 hover:bg-red-50 hover:text-[#C00303]"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Edit
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setDetailItem(item)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-[#FDFDFD] px-2.5 py-1.5 text-xs font-medium text-[#171717] transition-colors hover:border-red-200 hover:bg-red-50 hover:text-[#C00303]"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Lihat Detail
                      </button>
                      {onDeleteRecord && (
                        <button
                          type="button"
                          disabled={deleting}
                          onClick={async () => {
                            if (!confirm(`Hapus catatan servis ${item.id} (${item.plateNumber})?`)) return;
                            setDeleting(true);
                            try {
                              await onDeleteRecord(item);
                            } finally {
                              setDeleting(false);
                            }
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-medium text-rose-700 transition-colors hover:bg-rose-100 disabled:opacity-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Hapus
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="mt-4 flex flex-col items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500 sm:flex-row">
        <span>
          Halaman <strong className="text-slate-800">{safePage}</strong> dari{' '}
          <strong className="text-slate-800">{totalPages}</strong> ({filteredRecords.length} data)
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            Sebelumnya
          </button>
          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45"
          >
            Berikutnya
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Detail Modal */}
      <Modal
        open={Boolean(detailItem)}
        onClose={() => setDetailItem(null)}
        title={`Detail Servis · ${detailItem?.id ?? ''}`}
        subtitle="Rincian data pekerjaan servis armada"
      >
        {detailItem && (
          <div className="space-y-4 text-sm">
            <div className="flex items-center justify-between rounded-lg bg-slate-50 p-3.5">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#C00303] text-[#FDFDFD]">
                  <Wrench className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-semibold text-[#171717]">{detailItem.plateNumber}</p>
                  <p className="text-xs text-slate-500">{detailItem.motorName}</p>
                </div>
              </div>
              <StatusBadge label={detailItem.status} />
            </div>

            <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-lg border border-slate-100 p-3">
                <dt className="text-[11px] font-medium uppercase text-slate-400">Tanggal Servis</dt>
                <dd className="mt-0.5 text-xs font-semibold text-slate-800">
                  {formatDateID(detailItem.date)}
                </dd>
              </div>
              <div className="rounded-lg border border-slate-100 p-3">
                <dt className="text-[11px] font-medium uppercase text-slate-400">Jenis Servis</dt>
                <dd className="mt-0.5 text-xs font-semibold text-slate-800">
                  {detailItem.serviceType}
                </dd>
              </div>
              <div className="rounded-lg border border-slate-100 p-3">
                <dt className="text-[11px] font-medium uppercase text-slate-400">Odometer</dt>
                <dd className="mt-0.5 text-xs font-semibold text-slate-800">
                  {formatNumber(detailItem.odometer)} km
                </dd>
              </div>
              <div className="rounded-lg border border-slate-100 p-3">
                <dt className="text-[11px] font-medium uppercase text-slate-400">Total Biaya</dt>
                <dd className="mt-0.5 text-xs font-bold text-[#C00303]">
                  {formatRupiah(detailItem.cost)}
                </dd>
              </div>
              <div className="rounded-lg border border-slate-100 p-3">
                <dt className="text-[11px] font-medium uppercase text-slate-400">Mekanik</dt>
                <dd className="mt-0.5 text-xs font-semibold text-slate-800">{detailItem.mechanic}</dd>
              </div>
              <div className="rounded-lg border border-slate-100 p-3">
                <dt className="text-[11px] font-medium uppercase text-slate-400">Bengkel</dt>
                <dd className="mt-0.5 text-xs font-semibold text-slate-800">{detailItem.workshop}</dd>
              </div>
            </dl>

            <div className="rounded-lg border border-slate-100 p-3">
              <p className="text-[11px] font-medium uppercase text-slate-400">Catatan Pekerjaan</p>
              <p className="mt-1 text-xs leading-relaxed text-slate-700">{detailItem.description}</p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
              <span>Jadwal servis berikutnya: {formatDateID(detailItem.nextScheduleDate)}</span>
              <div className="flex items-center gap-2">
                {onEditRecord && (
                  <button
                    type="button"
                    onClick={() => {
                      const target = detailItem;
                      setDetailItem(null);
                      onEditRecord(target);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 bg-[#FDFDFD] px-3 py-1.5 font-medium text-[#171717] hover:border-red-200 hover:bg-red-50 hover:text-[#C00303]"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Edit
                  </button>
                )}
                {onDeleteRecord && (
                  <button
                    type="button"
                    disabled={deleting}
                    onClick={async () => {
                      if (!confirm(`Hapus catatan servis ${detailItem.id} (${detailItem.plateNumber})?`)) return;
                      setDeleting(true);
                      try {
                        await onDeleteRecord(detailItem);
                        setDetailItem(null);
                      } finally {
                        setDeleting(false);
                      }
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 font-medium text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    {deleting ? 'Menghapus...' : 'Hapus'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setDetailItem(null)}
                  className="rounded-lg bg-[#171717] px-3.5 py-1.5 font-medium text-[#FDFDFD] hover:bg-neutral-800"
                >
                  Tutup
                </button>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </section>
  );
}
