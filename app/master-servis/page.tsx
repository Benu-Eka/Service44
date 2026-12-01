'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  CalendarClock,
  CheckCircle2,
  Gauge,
  ListChecks,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Wrench,
} from 'lucide-react';
import { type ServiceTypeMaster } from '@/lib/demoData';
import { formatNumber, formatRupiah } from '@/lib/formatters';
import { useServiceMaster } from '@/components/ServiceMasterContext';
import { StatusBadge } from '@/components/StatusBadge';
import { StatCard } from '@/components/StatCard';
import { Modal } from '@/components/Modal';
import { useAuth } from '@/components/AuthContext';

interface ServiceFormState {
  code: string;
  name: string;
  intervalKm: string;
  intervalDays: string;
  defaultCost: string;
  description: string;
  status: 'Aktif' | 'Nonaktif';
}

const EMPTY_FORM: ServiceFormState = {
  code: '',
  name: '',
  intervalKm: '3000',
  intervalDays: '90',
  defaultCost: '250000',
  description: '',
  status: 'Aktif',
};

export default function MasterServisPage() {
  const { canEditOperational } = useAuth();
  const {
    serviceTypes,
    activeServiceTypes,
    addServiceType,
    updateServiceType,
    toggleServiceTypeStatus,
    resetServiceTypes,
  } = useServiceMaster();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'Semua' | 'Aktif' | 'Nonaktif'>('Semua');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<ServiceTypeMaster | null>(null);
  const [form, setForm] = useState<ServiceFormState>(EMPTY_FORM);
  const [notice, setNotice] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return serviceTypes.filter((item) => {
      const matchSearch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.code.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q);
      const matchStatus = statusFilter === 'Semua' || item.status === statusFilter;
      return matchSearch && matchStatus;
    });
  }, [serviceTypes, search, statusFilter]);

  const shortestKm = useMemo(() => {
    if (activeServiceTypes.length === 0) return 0;
    return Math.min(...activeServiceTypes.map((s) => s.intervalKm));
  }, [activeServiceTypes]);

  const shortestDays = useMemo(() => {
    if (activeServiceTypes.length === 0) return 0;
    return Math.min(...activeServiceTypes.map((s) => s.intervalDays));
  }, [activeServiceTypes]);

  const openAddModal = () => {
    setEditingItem(null);
    setForm({
      ...EMPTY_FORM,
      code: `SRV-${String(serviceTypes.length + 1).padStart(2, '0')}`,
    });
    setModalOpen(true);
  };

  const openEditModal = (item: ServiceTypeMaster) => {
    setEditingItem(item);
    setForm({
      code: item.code,
      name: item.name,
      intervalKm: String(item.intervalKm),
      intervalDays: String(item.intervalDays),
      defaultCost: String(item.defaultCost),
      description: item.description,
      status: item.status,
    });
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;

    const payload = {
      code: form.code.trim().toUpperCase() || `SRV-${serviceTypes.length + 1}`,
      name: form.name.trim(),
      intervalKm: Math.max(500, Number(form.intervalKm) || 2000),
      intervalDays: Math.max(7, Number(form.intervalDays) || 60),
      defaultCost: Math.max(0, Number(form.defaultCost) || 0),
      description: form.description.trim() || 'Perawatan standar armada GARASI44.',
      status: form.status,
    };

    if (editingItem) {
      updateServiceType(editingItem.id, payload);
      setNotice(
        `Interval & detail "${payload.name}" (${formatNumber(payload.intervalKm)} km / ${payload.intervalDays} hari) berhasil diperbarui.`
      );
    } else {
      addServiceType(payload);
      setNotice(`Jenis servis baru "${payload.name}" berhasil ditambahkan ke pilihan Input Servis.`);
    }

    setModalOpen(false);
    setEditingItem(null);
  };

  const handleRefresh = () => {
    resetServiceTypes();
    setNotice('Daftar jenis servis & interval dimuat ulang dari database.');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-2xl font-bold tracking-tight text-[#171717]">Master Servis</h2>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            Atur daftar pilihan jenis servis beserta interval kilometer dan hari untuk dipakai di
            menu Input Servis.
          </p>
        </div>

        {canEditOperational && (
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/input-servis"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
            >
              <Wrench className="h-3.5 w-3.5 text-slate-500" />
              Ke Input Servis
            </Link>
            <button
              type="button"
              onClick={openAddModal}
              className="inline-flex items-center gap-1.5 rounded-lg g44-btn-gradient px-4 py-2 text-xs font-semibold text-white shadow-sm"
            >
              <Plus className="h-4 w-4" />
              Tambah Jenis Servis
            </button>
          </div>
        )}
      </div>

      {notice && (
        <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800">
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="font-semibold underline hover:no-underline"
          >
            Tutup
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Jenis Servis"
          value={`${serviceTypes.length} jenis`}
          caption="Master kategori pekerjaan servis"
          icon={ListChecks}
          tone="navy"
        />
        <StatCard
          title="Pilihan Aktif"
          value={`${activeServiceTypes.length} jenis`}
          caption="Tampil di form Input Servis"
          icon={CheckCircle2}
          tone="green"
        />
        <StatCard
          title="Interval KM Terpendek"
          value={`${formatNumber(shortestKm)} km`}
          caption="Acuan pengingat jarak tempuh"
          icon={Gauge}
          tone="blue"
        />
        <StatCard
          title="Interval Hari Terpendek"
          value={`${shortestDays} hari`}
          caption="Acuan pengingat kalender"
          icon={CalendarClock}
          tone="yellow"
        />
      </div>

      <section className="rounded-xl border border-neutral-200 bg-[#FDFDFD] p-5 shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari kode, jenis servis, atau deskripsi..."
              className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-xs text-slate-800 placeholder:text-slate-400 focus:border-[#C00303] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(['Semua', 'Aktif', 'Nonaktif'] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                  statusFilter === status
                    ? 'bg-[#C00303] text-[#FDFDFD]'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
                }`}
              >
                {status}
              </button>
            ))}

            <button
              type="button"
              onClick={handleRefresh}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Muat Ulang
            </button>
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[780px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <th className="rounded-l-lg px-3 py-3">Kode</th>
                <th className="px-3 py-3">Jenis Servis</th>
                <th className="px-3 py-3">Interval KM</th>
                <th className="px-3 py-3">Interval Hari</th>
                <th className="px-3 py-3">Estimasi Biaya</th>
                <th className="px-3 py-3">Status</th>
                <th className="rounded-r-lg px-3 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-3 py-10 text-center text-xs text-slate-500">
                    Tidak ada jenis servis yang sesuai filter.
                  </td>
                </tr>
              ) : (
                filtered.map((item) => (
                  <tr key={item.id} className="transition-colors hover:bg-slate-50/70">
                    <td className="whitespace-nowrap px-3 py-3 text-xs font-semibold text-slate-500">
                      {item.code}
                    </td>
                    <td className="px-3 py-3">
                      <p className="text-xs font-semibold text-[#171717]">{item.name}</p>
                      <p className="mt-0.5 text-[11px] text-slate-500">{item.description}</p>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-xs font-semibold text-[#C00303]">
                      Setiap {formatNumber(item.intervalKm)} km
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-xs font-medium text-slate-700">
                      Setiap {item.intervalDays} hari
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-xs font-semibold text-[#171717]">
                      {formatRupiah(item.defaultCost)}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3">
                      <StatusBadge label={item.status} />
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-right">
                      {canEditOperational ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(item)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:border-red-200 hover:bg-red-50 hover:text-[#C00303]"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            Atur Interval
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleServiceTypeStatus(item.id)}
                            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                          >
                            {item.status === 'Aktif' ? 'Nonaktifkan' : 'Aktifkan'}
                          </button>
                        </div>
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
      </section>

      <Modal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingItem(null);
        }}
        title={
          editingItem ? `Atur Interval · ${editingItem.name}` : 'Tambah Jenis Servis Baru'
        }
        subtitle="Perubahan langsung diterapkan ke pilihan Input Servis"
      >
        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block font-semibold text-slate-700">Kode</label>
              <input
                type="text"
                value={form.code}
                onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))}
                placeholder="SRV-OLI"
                className="h-9 w-full rounded-lg border border-slate-200 px-3 text-slate-800 focus:border-[#C00303] focus:outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block font-semibold text-slate-700">
                Nama Jenis Servis *
              </label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="Contoh: Ganti Oli Mesin"
                className="h-9 w-full rounded-lg border border-slate-200 px-3 text-slate-800 focus:border-[#C00303] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block font-semibold text-slate-700">Interval KM *</label>
              <input
                type="number"
                required
                min={500}
                step={500}
                value={form.intervalKm}
                onChange={(e) => setForm((f) => ({ ...f, intervalKm: e.target.value }))}
                className="h-9 w-full rounded-lg border border-slate-200 px-3 text-slate-800 focus:border-[#C00303] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold text-slate-700">Interval Hari *</label>
              <input
                type="number"
                required
                min={7}
                step={1}
                value={form.intervalDays}
                onChange={(e) => setForm((f) => ({ ...f, intervalDays: e.target.value }))}
                className="h-9 w-full rounded-lg border border-slate-200 px-3 text-slate-800 focus:border-[#C00303] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold text-slate-700">
                Estimasi Biaya (Rp)
              </label>
              <input
                type="number"
                min={0}
                step={5000}
                value={form.defaultCost}
                onChange={(e) => setForm((f) => ({ ...f, defaultCost: e.target.value }))}
                className="h-9 w-full rounded-lg border border-slate-200 px-3 text-slate-800 focus:border-[#C00303] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block font-semibold text-slate-700">Status</label>
            <select
              value={form.status}
              onChange={(e) =>
                setForm((f) => ({ ...f, status: e.target.value as 'Aktif' | 'Nonaktif' }))
              }
              className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-slate-800 focus:border-[#C00303] focus:outline-none sm:max-w-[200px]"
            >
              <option value="Aktif">Aktif</option>
              <option value="Nonaktif">Nonaktif</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block font-semibold text-slate-700">Cakupan Pekerjaan</label>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              placeholder="Deskripsi singkat pekerjaan pada jenis servis ini..."
              className="w-full rounded-lg border border-slate-200 p-3 text-slate-800 focus:border-[#C00303] focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={() => {
                setModalOpen(false);
                setEditingItem(null);
              }}
              className="rounded-lg border border-slate-200 px-3.5 py-2 font-medium text-slate-600 hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              type="submit"
              className="rounded-lg g44-btn-gradient px-4 py-2 font-semibold text-white"
            >
              Simpan Perubahan
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
