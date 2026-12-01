'use client';

import React, { useMemo, useState, useEffect } from 'react';
import { Download, FileSpreadsheet } from 'lucide-react';
import { RecentServices } from '@/components/RecentServices';
import {
  type ServiceCategory,
  type ServiceRecord,
  type ServiceRecordStatus,
} from '@/lib/demoData';
import { formatRupiah } from '@/lib/formatters';
import { useServiceMaster } from '@/components/ServiceMasterContext';
import { exportToExcel } from '@/lib/excelExport';
import { useAuth } from '@/components/AuthContext';
import { Modal } from '@/components/Modal';

interface RawDbRecord {
  id: number;
  recordNumber: string;
  serviceDate: string;
  odometer: number;
  mechanic: string;
  workshop: string;
  cost: number;
  status: string;
  description: string | null;
  nextScheduleDate: string | null;
  motorcycle: { plateNumber: string; name: string };
  serviceType: { name: string };
}

function mapRawToRecord(r: RawDbRecord): ServiceRecord {
  const statusMap: Record<string, 'Selesai' | 'Proses' | 'Menunggu Sparepart'> = {
    Selesai: 'Selesai',
    Proses: 'Proses',
    Menunggu_Sparepart: 'Menunggu Sparepart',
  };
  return {
    id: r.recordNumber,
    date: r.serviceDate.split('T')[0],
    plateNumber: r.motorcycle?.plateNumber || '-',
    motorName: r.motorcycle?.name || '-',
    serviceType: r.serviceType?.name || 'Servis Berkala',
    description: r.description || '',
    odometer: r.odometer,
    mechanic: r.mechanic,
    workshop: r.workshop,
    cost: r.cost,
    status: statusMap[r.status] || 'Selesai',
    nextScheduleDate: r.nextScheduleDate ? r.nextScheduleDate.split('T')[0] : '',
    isDemo: true,
  };
}

export default function RiwayatServisPage() {
  const { isSuperAdmin } = useAuth();
  const { serviceTypes } = useServiceMaster();
  const [categoryFilter, setCategoryFilter] = useState<'Semua' | ServiceCategory>('Semua');
  const [records, setRecords] = useState<ServiceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);

  // Edit modal state (Super Admin only)
  const [editingRecord, setEditingRecord] = useState<ServiceRecord | null>(null);
  const [editServiceTypeId, setEditServiceTypeId] = useState('');
  const [editDate, setEditDate] = useState('');
  const [editOdometer, setEditOdometer] = useState('0');
  const [editCost, setEditCost] = useState('0');
  const [editMechanic, setEditMechanic] = useState('');
  const [editWorkshop, setEditWorkshop] = useState('');
  const [editStatus, setEditStatus] = useState<ServiceRecordStatus>('Selesai');
  const [editNextDate, setEditNextDate] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch('/api/services?pageSize=200');
        if (res.ok) {
          const json = await res.json();
          if (json.success && json.data?.records && Array.isArray(json.data.records)) {
            setRecords(json.data.records.map(mapRawToRecord));
          }
        }
      } catch (e) {
        console.warn('Failed to load services from API:', e);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const openEditModal = (rec: ServiceRecord) => {
    setEditingRecord(rec);
    const matchedType = serviceTypes.find((s) => s.name === rec.serviceType);
    setEditServiceTypeId(matchedType ? String(matchedType.id) : '');
    setEditDate(rec.date);
    setEditOdometer(String(rec.odometer));
    setEditCost(String(rec.cost));
    setEditMechanic(rec.mechanic);
    setEditWorkshop(rec.workshop);
    setEditStatus(rec.status);
    setEditNextDate(rec.nextScheduleDate || '');
    setEditDescription(rec.description || '');
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRecord) return;

    try {
      setSavingEdit(true);
      const res = await fetch(`/api/services/${encodeURIComponent(editingRecord.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...(editServiceTypeId ? { serviceTypeId: Number(editServiceTypeId) } : {}),
          serviceDate: editDate,
          odometer: Number(editOdometer) || 0,
          cost: Number(editCost) || 0,
          mechanic: editMechanic,
          workshop: editWorkshop,
          status: editStatus,
          nextScheduleDate: editNextDate || null,
          description: editDescription,
        }),
      });
      const json = await res.json();
      if (res.ok && json.success && json.data) {
        const mapped = mapRawToRecord(json.data);
        setRecords((prev) => prev.map((r) => (r.id === mapped.id ? mapped : r)));
        setNotice(`Riwayat servis ${mapped.id} (${mapped.plateNumber}) berhasil diperbarui.`);
        setEditingRecord(null);
      } else {
        alert(json.error || 'Gagal memperbarui riwayat servis.');
      }
    } catch (err) {
      alert('Error koneksi: ' + (err as Error).message);
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDeleteRecord = async (record: ServiceRecord) => {
    try {
      const res = await fetch(`/api/services/${encodeURIComponent(record.id)}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        setRecords((prev) => prev.filter((r) => r.id !== record.id));
        setNotice(`Riwayat servis ${record.id} berhasil dihapus.`);
      } else {
        const json = await res.json().catch(() => ({}));
        alert(json.error || 'Gagal menghapus riwayat servis.');
      }
    } catch (e) {
      alert('Error koneksi: ' + (e as Error).message);
    }
  };

  const filteredByCategory = useMemo(() => {
    if (categoryFilter === 'Semua') return records;
    return records.filter((r) => r.serviceType === categoryFilter);
  }, [records, categoryFilter]);

  const totalCost = filteredByCategory.reduce((acc, item) => acc + item.cost, 0);

  const handleExportCsv = () => {
    const header = ['ID', 'Tanggal', 'Nomor Polisi', 'Motor', 'Jenis Servis', 'Biaya', 'Status'];
    const rows = filteredByCategory.map((r) => [
      r.id,
      r.date,
      r.plateNumber,
      r.motorName,
      r.serviceType,
      String(r.cost),
      r.status,
    ]);
    const csv = [header, ...rows].map((row) => row.map((c) => `"${c}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'riwayat-servis-garasi44.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleExportExcel = () => {
    exportToExcel('riwayat-servis-garasi44.xlsx', [
      {
        name: 'Riwayat Servis',
        rows: filteredByCategory.map((r) => ({
          'No. Transaksi': r.id,
          'Tanggal Servis': r.date,
          'Nomor Polisi': r.plateNumber,
          'Nama Motor': r.motorName,
          'Jenis Servis': r.serviceType,
          'Odometer (km)': r.odometer,
          Mekanik: r.mechanic || '-',
          Bengkel: r.workshop || '-',
          'Biaya (Rp)': r.cost,
          Status: r.status,
          'Jadwal Berikutnya': r.nextScheduleDate || '-',
          Catatan: r.description || '-',
        })),
      },
    ]);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-2xl font-bold tracking-tight text-[#171717]">Riwayat Servis</h2>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            Arsip riwayat pekerjaan servis armada ({records.length} data) · Total biaya terpilih:{' '}
            <strong className="text-slate-800">{formatRupiah(totalCost)}</strong>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as 'Semua' | ServiceCategory)}
            aria-label="Filter kategori servis"
            className="h-9 rounded-lg border border-slate-200 bg-[#FDFDFD] px-3 text-xs font-medium text-slate-700 focus:border-[#C00303] focus:outline-none"
          >
            <option value="Semua">Semua Jenis Servis</option>
            {serviceTypes.map((srv) => (
              <option key={srv.id} value={srv.name}>
                {srv.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filteredByCategory.length === 0}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-[#FDFDFD] px-3 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" />
            CSV
          </button>

          <button
            type="button"
            onClick={handleExportExcel}
            disabled={filteredByCategory.length === 0}
            className="g44-btn-gradient inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold text-white shadow-sm disabled:cursor-not-allowed disabled:opacity-50"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            Export Excel
          </button>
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

      <RecentServices
        records={filteredByCategory}
        pageSize={8}
        title={loading ? 'Memuat riwayat servis...' : 'Daftar Riwayat Servis Armada'}
        onEditRecord={isSuperAdmin ? openEditModal : undefined}
        onDeleteRecord={isSuperAdmin ? handleDeleteRecord : undefined}
      />

      {/* Modal Edit Riwayat Servis (Super Admin Only) */}
      <Modal
        open={Boolean(editingRecord)}
        onClose={() => !savingEdit && setEditingRecord(null)}
        title={`Edit Riwayat Servis · ${editingRecord?.id ?? ''}`}
        subtitle={`${editingRecord?.plateNumber ?? ''} — ${editingRecord?.motorName ?? ''}`}
      >
        <form onSubmit={handleSaveEdit} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-semibold text-slate-700">Tanggal Servis *</label>
              <input
                type="date"
                required
                value={editDate}
                onChange={(e) => setEditDate(e.target.value)}
                className="h-9 w-full rounded-lg border border-slate-200 px-3 text-slate-800 focus:border-[#C00303] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block font-semibold text-slate-700">Jenis Servis *</label>
              <select
                value={editServiceTypeId}
                onChange={(e) => setEditServiceTypeId(e.target.value)}
                className="h-9 w-full rounded-lg border border-slate-200 bg-[#FDFDFD] px-3 text-slate-800 focus:border-[#C00303] focus:outline-none"
              >
                {serviceTypes.map((srv) => (
                  <option key={srv.id} value={srv.id}>
                    {srv.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block font-semibold text-slate-700">Odometer (km) *</label>
              <input
                type="number"
                required
                min={0}
                value={editOdometer}
                onChange={(e) => setEditOdometer(e.target.value)}
                className="h-9 w-full rounded-lg border border-slate-200 px-3 text-slate-800 focus:border-[#C00303] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block font-semibold text-slate-700">Total Biaya (Rp) *</label>
              <input
                type="number"
                required
                min={0}
                value={editCost}
                onChange={(e) => setEditCost(e.target.value)}
                className="h-9 w-full rounded-lg border border-slate-200 px-3 text-slate-800 focus:border-[#C00303] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block font-semibold text-slate-700">Mekanik</label>
              <input
                type="text"
                value={editMechanic}
                onChange={(e) => setEditMechanic(e.target.value)}
                className="h-9 w-full rounded-lg border border-slate-200 px-3 text-slate-800 focus:border-[#C00303] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block font-semibold text-slate-700">Bengkel</label>
              <input
                type="text"
                value={editWorkshop}
                onChange={(e) => setEditWorkshop(e.target.value)}
                className="h-9 w-full rounded-lg border border-slate-200 px-3 text-slate-800 focus:border-[#C00303] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block font-semibold text-slate-700">Status Pekerjaan</label>
              <select
                value={editStatus}
                onChange={(e) => setEditStatus(e.target.value as ServiceRecordStatus)}
                className="h-9 w-full rounded-lg border border-slate-200 bg-[#FDFDFD] px-3 text-slate-800 focus:border-[#C00303] focus:outline-none"
              >
                <option value="Selesai">Selesai</option>
                <option value="Proses">Proses</option>
                <option value="Menunggu Sparepart">Menunggu Sparepart</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block font-semibold text-slate-700">Jadwal Berikutnya</label>
              <input
                type="date"
                value={editNextDate}
                onChange={(e) => setEditNextDate(e.target.value)}
                className="h-9 w-full rounded-lg border border-slate-200 px-3 text-slate-800 focus:border-[#C00303] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block font-semibold text-slate-700">Catatan Pekerjaan</label>
            <textarea
              rows={3}
              value={editDescription}
              onChange={(e) => setEditDescription(e.target.value)}
              className="w-full rounded-lg border border-slate-200 p-2.5 text-slate-800 focus:border-[#C00303] focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
            <button
              type="button"
              disabled={savingEdit}
              onClick={() => setEditingRecord(null)}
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
