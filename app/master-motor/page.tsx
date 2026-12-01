'use client';

import React, { useMemo, useState, useEffect } from 'react';
import {
  Bike,
  ChevronLeft,
  ChevronRight,
  Eye,
  FileSpreadsheet,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import {
  type MotorStatus,
  type Motorcycle,
} from '@/lib/demoData';
import { formatDateID, formatNumber } from '@/lib/formatters';
import { exportToExcel } from '@/lib/excelExport';
import { StatusBadge } from '@/components/StatusBadge';
import { Modal } from '@/components/Modal';
import { useAuth } from '@/components/AuthContext';

const PAGE_SIZE = 10;

interface DbMotorcycle {
  id: number;
  plateNumber: string;
  name: string;
  brand: string;
  year: number;
  odometer: number;
  unitStatus: 'Aktif' | 'Tidak_Aktif';
  assignedArea: string;
  lastServiceDate: string | null;
  nextServiceDate: string | null;
  serviceStatus: 'Aman' | 'Segera_Servis' | 'Terlambat';
}

function mapDbToMotorcycle(m: DbMotorcycle): Motorcycle {
  return {
    id: `MTR-${String(m.id).padStart(3, '0')}`,
    plateNumber: m.plateNumber,
    name: m.name,
    brand: m.brand,
    year: m.year,
    odometer: m.odometer,
    unitStatus: m.unitStatus === 'Tidak_Aktif' ? 'Tidak Aktif' : 'Aktif',
    serviceStatus:
      m.serviceStatus === 'Segera_Servis'
        ? 'Segera Servis'
        : m.serviceStatus === 'Terlambat'
          ? 'Terlambat'
          : 'Aman',
    nextServiceType: 'Servis Berkala & Ganti Oli',
    nextServiceDate: m.nextServiceDate ? m.nextServiceDate.split('T')[0] : '2027-02-28',
    lastServiceDate: m.lastServiceDate ? m.lastServiceDate.split('T')[0] : '2026-11-28',
    assignedArea: m.assignedArea,
    isDemo: true,
  };
}

export default function MasterMotorPage() {
  const { canEditOperational, isSuperAdmin } = useAuth();
  const [motors, setMotors] = useState<Motorcycle[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'Semua' | MotorStatus>('Semua');
  const [page, setPage] = useState(1);

  const [addOpen, setAddOpen] = useState(false);
  const [detailMotor, setDetailMotor] = useState<Motorcycle | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Edit motor state (Super Admin only)
  const [editingMotor, setEditingMotor] = useState<Motorcycle | null>(null);
  const [editPlateNumber, setEditPlateNumber] = useState('');
  const [editName, setEditName] = useState('');
  const [editBrand, setEditBrand] = useState('Honda');
  const [editYear, setEditYear] = useState('2024');
  const [editOdometer, setEditOdometer] = useState('0');
  const [editAssignedArea, setEditAssignedArea] = useState('Operasional Pusat');
  const [editUnitStatus, setEditUnitStatus] = useState<MotorStatus>('Aktif');
  const [savingEdit, setSavingEdit] = useState(false);

  // Add form state
  const [plateNumber, setPlateNumber] = useState('');
  const [name, setName] = useState('');
  const [brand, setBrand] = useState('Honda');
  const [year, setYear] = useState('2025');
  const [odometer, setOdometer] = useState('1500');
  const [assignedArea, setAssignedArea] = useState('Operasional Pusat');
  const [unitStatus, setUnitStatus] = useState<MotorStatus>('Aktif');

  const reloadMotors = async () => {
    try {
      const res = await fetch('/api/motorcycles');
      if (res.ok) {
        const json = await res.json();
        if (json.success && Array.isArray(json.data)) {
          setMotors(json.data.map(mapDbToMotorcycle));
        }
      }
    } catch (e) {
      console.error('Failed to reload motors:', e);
    }
  };

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch('/api/motorcycles');
        if (res.ok) {
          const json = await res.json();
          if (json.success && Array.isArray(json.data)) {
            setMotors(json.data.map(mapDbToMotorcycle));
          }
        }
      } catch (e) {
        console.error('Failed to load motors from database:', e);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const openEditModal = (motor: Motorcycle) => {
    setEditingMotor(motor);
    setEditPlateNumber(motor.plateNumber);
    setEditName(motor.name);
    setEditBrand(motor.brand);
    setEditYear(String(motor.year));
    setEditOdometer(String(motor.odometer));
    setEditAssignedArea(motor.assignedArea);
    setEditUnitStatus(motor.unitStatus);
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMotor || !editPlateNumber.trim() || !editName.trim()) return;

    const numericId = Number(editingMotor.id.replace('MTR-', ''));
    try {
      setSavingEdit(true);
      const res = await fetch(`/api/motorcycles/${numericId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          plateNumber: editPlateNumber.trim(),
          name: editName.trim(),
          brand: editBrand,
          year: Number(editYear) || 2024,
          odometer: Number(editOdometer) || 0,
          unitStatus: editUnitStatus,
          assignedArea: editAssignedArea.trim() || 'Operasional Pusat',
        }),
      });
      const json = await res.json();
      if (res.ok && json.success) {
        setNotice(`Data unit ${editPlateNumber.toUpperCase()} (${editName}) berhasil diperbarui!`);
        setEditingMotor(null);
        await reloadMotors();
      } else {
        alert(json.error || 'Gagal memperbarui data motor.');
      }
    } catch (err) {
      alert('Error koneksi: ' + (err as Error).message);
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDeleteMotor = async (motor: Motorcycle) => {
    if (
      !confirm(
        `Hapus unit motor ${motor.plateNumber} (${motor.name}) beserta seluruh riwayat servisnya?`
      )
    ) {
      return;
    }

    const numericId = Number(motor.id.replace('MTR-', ''));
    try {
      setDeletingId(motor.id);
      const res = await fetch(`/api/motorcycles/${numericId}`, { method: 'DELETE' });
      const json = await res.json();
      if (json.success) {
        setDetailMotor(null);
        setNotice(`Unit motor ${motor.plateNumber} berhasil dihapus dari database.`);
        await reloadMotors();
      } else {
        alert(json.error || 'Gagal menghapus unit motor.');
      }
    } catch (err) {
      alert('Error koneksi: ' + (err as Error).message);
    } finally {
      setDeletingId(null);
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return motors.filter((m) => {
      const matchSearch =
        !q ||
        m.plateNumber.toLowerCase().includes(q) ||
        m.name.toLowerCase().includes(q) ||
        m.assignedArea.toLowerCase().includes(q);
      const matchStatus = statusFilter === 'Semua' || m.unitStatus === statusFilter;
      return matchSearch && matchStatus;
    });
  }, [motors, search, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const activeCount = motors.filter((m) => m.unitStatus === 'Aktif').length;
  const inactiveCount = motors.length - activeCount;

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!plateNumber.trim() || !name.trim()) return;

    try {
      const res = await fetch('/api/motorcycles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          plateNumber: plateNumber.trim().toUpperCase(),
          name: name.trim(),
          brand,
          year: Number(year) || 2025,
          odometer: Number(odometer) || 0,
          unitStatus,
          assignedArea,
        }),
      });

      const json = await res.json();
      if (json.success) {
        setNotice(`Unit ${plateNumber.toUpperCase()} (${name}) berhasil disimpan ke database sistem!`);
        setPlateNumber('');
        setName('');
        setAddOpen(false);
        setPage(1);
        await reloadMotors();
      } else {
        alert(json.error || 'Gagal menyimpan unit motor.');
      }
    } catch (err) {
      alert('Error koneksi: ' + (err as Error).message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-2xl font-bold tracking-tight text-[#171717]">Master Motor</h2>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            Kelola data armada sepeda motor ({motors.length} total · {activeCount} aktif ·{' '}
            {inactiveCount} tidak aktif).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={filtered.length === 0}
            onClick={() =>
              exportToExcel('data-armada-motor-garasi44.xlsx', [
                {
                  name: 'Data Motor',
                  rows: filtered.map((m) => ({
                    'Nomor Polisi': m.plateNumber,
                    'Nama Motor': m.name,
                    Merek: m.brand,
                    Tahun: m.year,
                    'Odometer (km)': m.odometer,
                    'Area Operasional': m.assignedArea,
                    'Status Unit': m.unitStatus,
                    'Status Servis': m.serviceStatus,
                    'Servis Terakhir': m.lastServiceDate || '-',
                    'Jadwal Berikutnya': m.nextServiceDate || '-',
                  })),
                },
              ])
            }
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-neutral-200 bg-[#FDFDFD] px-3.5 py-2.5 text-xs font-semibold text-[#171717] shadow-sm transition-colors hover:border-red-200 hover:bg-red-50 hover:text-[#C00303] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <FileSpreadsheet className="h-4 w-4" />
            Export Excel
          </button>
          {canEditOperational && (
            <button
              type="button"
              onClick={() => setAddOpen(true)}
              className="inline-flex items-center justify-center gap-2 rounded-lg g44-btn-gradient px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition-colors"
            >
              <Plus className="h-4 w-4" />
              Tambah Motor
            </button>
          )}
        </div>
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

      <section className="rounded-xl border border-neutral-200 bg-[#FDFDFD] p-5 shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Cari nopol, nama motor, atau area..."
              className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-xs text-slate-800 placeholder:text-slate-400 focus:border-[#C00303] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(['Semua', 'Aktif', 'Tidak Aktif'] as const).map((status) => (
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
            ))}
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <th className="rounded-l-lg px-3 py-3">Nomor Polisi</th>
                <th className="px-3 py-3">Nama Motor</th>
                <th className="px-3 py-3">Tahun</th>
                <th className="px-3 py-3">Odometer</th>
                <th className="px-3 py-3">Area Operasional</th>
                <th className="px-3 py-3">Status Unit</th>
                <th className="px-3 py-3">Status Servis</th>
                <th className="rounded-r-lg px-3 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={8} className="px-3 py-10 text-center text-xs text-slate-500">
                    Memuat data armada dari database MySQL...
                  </td>
                </tr>
              ) : paged.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-3 py-10 text-center text-xs text-slate-500">
                    {motors.length === 0 ? (
                      <div className="space-y-1">
                        <p className="font-medium text-slate-700">Belum ada data armada motor terdaftar.</p>
                        <p className="text-slate-400">Silakan klik tombol &ldquo;Tambah Motor&rdquo; di atas untuk menginput unit armada pertama Anda.</p>
                      </div>
                    ) : (
                      'Tidak ada unit motor yang cocok dengan pencarian.'
                    )}
                  </td>
                </tr>
              ) : (
                paged.map((motor) => (
                  <tr key={motor.id} className="transition-colors hover:bg-slate-50/70">
                    <td className="whitespace-nowrap px-3 py-3 text-xs font-semibold text-[#171717]">
                      {motor.plateNumber}
                    </td>
                    <td className="px-3 py-3 text-xs text-slate-700">{motor.name}</td>
                    <td className="whitespace-nowrap px-3 py-3 text-xs text-slate-600">
                      {motor.year}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-xs font-medium text-slate-700">
                      {formatNumber(motor.odometer)} km
                    </td>
                    <td className="px-3 py-3 text-xs text-slate-600">{motor.assignedArea}</td>
                    <td className="whitespace-nowrap px-3 py-3">
                      <StatusBadge label={motor.unitStatus} />
                    </td>
                    <td className="whitespace-nowrap px-3 py-3">
                      <StatusBadge label={motor.serviceStatus} />
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {isSuperAdmin && (
                          <button
                            type="button"
                            onClick={() => openEditModal(motor)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:border-red-200 hover:bg-red-50 hover:text-[#C00303]"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            Edit
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setDetailMotor(motor)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:border-red-200 hover:bg-red-50 hover:text-[#C00303]"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Detail
                        </button>
                      </div>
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
            <strong className="text-slate-800">{totalPages}</strong> ({filtered.length} unit)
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

      {/* Modal Tambah Motor */}
      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Tambah Motor Baru"
        subtitle="Data unit armada akan disimpan ke database sistem"
      >
        <form onSubmit={handleAddSubmit} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-semibold text-slate-700">Nomor Polisi *</label>
              <input
                type="text"
                required
                value={plateNumber}
                onChange={(e) => setPlateNumber(e.target.value)}
                placeholder="Contoh: B 4445 GRS"
                className="h-9 w-full rounded-lg border border-slate-200 px-3 text-slate-800 focus:border-[#C00303] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold text-slate-700">Merek</label>
              <select
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-slate-800 focus:border-[#C00303] focus:outline-none"
              >
                <option value="Honda">Honda</option>
                <option value="Yamaha">Yamaha</option>
                <option value="Suzuki">Suzuki</option>
                <option value="Kawasaki">Kawasaki</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block font-semibold text-slate-700">Nama / Tipe Motor *</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Honda Vario 160"
              className="h-9 w-full rounded-lg border border-slate-200 px-3 text-slate-800 focus:border-[#C00303] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block font-semibold text-slate-700">Tahun</label>
              <input
                type="number"
                value={year}
                onChange={(e) => setYear(e.target.value)}
                min={2015}
                max={2027}
                className="h-9 w-full rounded-lg border border-slate-200 px-3 text-slate-800 focus:border-[#C00303] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold text-slate-700">Odometer (km)</label>
              <input
                type="number"
                value={odometer}
                onChange={(e) => setOdometer(e.target.value)}
                min={0}
                className="h-9 w-full rounded-lg border border-slate-200 px-3 text-slate-800 focus:border-[#C00303] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold text-slate-700">Status</label>
              <select
                value={unitStatus}
                onChange={(e) => setUnitStatus(e.target.value as MotorStatus)}
                className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-slate-800 focus:border-[#C00303] focus:outline-none"
              >
                <option value="Aktif">Aktif</option>
                <option value="Tidak Aktif">Tidak Aktif</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block font-semibold text-slate-700">Area Operasional</label>
            <input
              type="text"
              value={assignedArea}
              onChange={(e) => setAssignedArea(e.target.value)}
              className="h-9 w-full rounded-lg border border-slate-200 px-3 text-slate-800 focus:border-[#C00303] focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={() => setAddOpen(false)}
              className="rounded-lg border border-slate-200 px-3.5 py-2 font-medium text-slate-600 hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              type="submit"
              className="rounded-lg g44-btn-gradient px-4 py-2 font-semibold text-white"
            >
              Simpan ke Database
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal Detail Motor */}
      <Modal
        open={Boolean(detailMotor)}
        onClose={() => setDetailMotor(null)}
        title={`Detail Unit · ${detailMotor?.plateNumber ?? ''}`}
        subtitle="Informasi lengkap unit armada"
      >
        {detailMotor && (
          <div className="space-y-4 text-xs">
            <div className="flex items-center justify-between rounded-lg bg-slate-50 p-3.5">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#C00303] text-[#FDFDFD]">
                  <Bike className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-bold text-[#171717]">{detailMotor.name}</p>
                  <p className="text-slate-500">
                    {detailMotor.brand} · Tahun {detailMotor.year}
                  </p>
                </div>
              </div>
              <StatusBadge label={detailMotor.unitStatus} />
            </div>

            <dl className="grid grid-cols-2 gap-3">
              <div className="rounded-lg border border-slate-100 p-3">
                <dt className="text-[11px] uppercase text-slate-400">Odometer</dt>
                <dd className="mt-0.5 font-semibold text-slate-800">
                  {formatNumber(detailMotor.odometer)} km
                </dd>
              </div>
              <div className="rounded-lg border border-slate-100 p-3">
                <dt className="text-[11px] uppercase text-slate-400">Area Tugas</dt>
                <dd className="mt-0.5 font-semibold text-slate-800">{detailMotor.assignedArea}</dd>
              </div>
              <div className="rounded-lg border border-slate-100 p-3">
                <dt className="text-[11px] uppercase text-slate-400">Servis Terakhir</dt>
                <dd className="mt-0.5 font-semibold text-slate-800">
                  {formatDateID(detailMotor.lastServiceDate)}
                </dd>
              </div>
              <div className="rounded-lg border border-slate-100 p-3">
                <dt className="text-[11px] uppercase text-slate-400">Jadwal Berikutnya</dt>
                <dd className="mt-0.5 font-semibold text-slate-800">
                  {formatDateID(detailMotor.nextServiceDate)}
                </dd>
              </div>
            </dl>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
              <StatusBadge label={detailMotor.serviceStatus} />
              <div className="flex items-center gap-2">
                {isSuperAdmin && (
                  <button
                    type="button"
                    onClick={() => {
                      const target = detailMotor;
                      setDetailMotor(null);
                      openEditModal(target);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-medium text-slate-700 hover:border-red-200 hover:bg-red-50 hover:text-[#C00303]"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Edit
                  </button>
                )}
                {canEditOperational && (
                  <button
                    type="button"
                    disabled={deletingId === detailMotor.id}
                    onClick={() => handleDeleteMotor(detailMotor)}
                    className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 font-medium text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    {deletingId === detailMotor.id ? 'Menghapus...' : 'Hapus Unit'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setDetailMotor(null)}
                  className="rounded-lg bg-[#171717] px-3.5 py-1.5 font-medium text-white"
                >
                  Tutup
                </button>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Modal Edit Motor (Super Admin Only) */}
      <Modal
        open={Boolean(editingMotor)}
        onClose={() => !savingEdit && setEditingMotor(null)}
        title={`Edit Data Motor · ${editingMotor?.plateNumber ?? ''}`}
        subtitle="Perbarui informasi unit armada di database"
      >
        <form onSubmit={handleEditSubmit} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-semibold text-slate-700">Nomor Polisi *</label>
              <input
                type="text"
                required
                value={editPlateNumber}
                onChange={(e) => setEditPlateNumber(e.target.value)}
                className="h-9 w-full rounded-lg border border-slate-200 px-3 text-slate-800 focus:border-[#C00303] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold text-slate-700">Merek</label>
              <select
                value={editBrand}
                onChange={(e) => setEditBrand(e.target.value)}
                className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-slate-800 focus:border-[#C00303] focus:outline-none"
              >
                <option value="Honda">Honda</option>
                <option value="Yamaha">Yamaha</option>
                <option value="Suzuki">Suzuki</option>
                <option value="Kawasaki">Kawasaki</option>
                <option value="Lainnya">Lainnya</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block font-semibold text-slate-700">Nama / Tipe Motor *</label>
            <input
              type="text"
              required
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              className="h-9 w-full rounded-lg border border-slate-200 px-3 text-slate-800 focus:border-[#C00303] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block font-semibold text-slate-700">Tahun</label>
              <input
                type="number"
                value={editYear}
                onChange={(e) => setEditYear(e.target.value)}
                min={2010}
                max={2030}
                className="h-9 w-full rounded-lg border border-slate-200 px-3 text-slate-800 focus:border-[#C00303] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold text-slate-700">Odometer (km)</label>
              <input
                type="number"
                value={editOdometer}
                onChange={(e) => setEditOdometer(e.target.value)}
                min={0}
                className="h-9 w-full rounded-lg border border-slate-200 px-3 text-slate-800 focus:border-[#C00303] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold text-slate-700">Status</label>
              <select
                value={editUnitStatus}
                onChange={(e) => setEditUnitStatus(e.target.value as MotorStatus)}
                className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-slate-800 focus:border-[#C00303] focus:outline-none"
              >
                <option value="Aktif">Aktif</option>
                <option value="Tidak Aktif">Tidak Aktif</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block font-semibold text-slate-700">Area Operasional</label>
            <input
              type="text"
              value={editAssignedArea}
              onChange={(e) => setEditAssignedArea(e.target.value)}
              className="h-9 w-full rounded-lg border border-slate-200 px-3 text-slate-800 focus:border-[#C00303] focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
            <button
              type="button"
              disabled={savingEdit}
              onClick={() => setEditingMotor(null)}
              className="rounded-lg border border-slate-200 px-3.5 py-2 font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={savingEdit}
              className="g44-btn-gradient rounded-lg px-4 py-2 font-semibold text-white disabled:opacity-50"
            >
              {savingEdit ? 'Menyimpan...' : 'Simpan Perubahan'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
