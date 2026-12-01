'use client';

import React, { useMemo, useRef, useState, useEffect } from 'react';
import Link from 'next/link';
import {
  CalendarClock,
  CheckCircle2,
  Gauge,
  Lock,
  Plus,
  RotateCcw,
  Save,
  Settings2,
  Wrench,
} from 'lucide-react';
import { type ServiceRecordStatus } from '@/lib/demoData';
import { formatDateID, formatNumber, formatRupiah } from '@/lib/formatters';
import { useServiceMaster } from '@/components/ServiceMasterContext';
import { Modal } from '@/components/Modal';

interface MotorOption {
  id: number;
  plateNumber: string;
  name: string;
  odometer: number;
  assignedArea: string;
}

interface SubmittedRecordSummary {
  id: string;
  plateNumber: string;
  motorName: string;
  serviceType: string;
  intervalKm: number;
  intervalDays: number;
  nextScheduleDate: string;
  cost: number;
  date: string;
}

function addDaysToIsoDate(dateStr: string, days: number): string {
  const base = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(base.getTime())) return dateStr;
  base.setDate(base.getDate() + days);
  const yyyy = base.getFullYear();
  const mm = String(base.getMonth() + 1).padStart(2, '0');
  const dd = String(base.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export default function InputServisPage() {
  const { activeServiceTypes } = useServiceMaster();
  const defaultService = activeServiceTypes[0];

  const [motors, setMotors] = useState<MotorOption[]>([]);
  const [loadingMotors, setLoadingMotors] = useState(true);

  const [selectedMotorId, setSelectedMotorId] = useState<string>('');
  const [serviceDate, setServiceDate] = useState('2026-11-29');
  const [selectedServiceId, setSelectedServiceId] = useState<string>('');
  const [odometer, setOdometer] = useState<string>('0');
  const [mechanic, setMechanic] = useState('Budi Santoso');
  const [workshop, setWorkshop] = useState('Bengkel Internal GARASI44');
  const [costInput, setCostInput] = useState<string | null>(null);
  const [status, setStatus] = useState<ServiceRecordStatus>('Selesai');
  const [customNextDate, setCustomNextDate] = useState<string | null>(null);
  const [description, setDescription] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);

  const [savedRecord, setSavedRecord] = useState<SubmittedRecordSummary | null>(null);
  const [successModalOpen, setSuccessModalOpen] = useState(false);
  const [submittedRecords, setSubmittedRecords] = useState<SubmittedRecordSummary[]>([]);

  const reloadMotors = async () => {
    try {
      const res = await fetch('/api/motorcycles');
      if (res.ok) {
        const json = await res.json();
        if (json.success && Array.isArray(json.data)) {
          setMotors(json.data);
        }
      }
    } catch (e) {
      console.error('Failed to reload motors:', e);
    }
  };

  useEffect(() => {
    async function load() {
      const params = new URLSearchParams(window.location.search);
      const qMotorId = params.get('motorId');
      const qServiceTypeId = params.get('serviceTypeId');
      if (qServiceTypeId) {
        setSelectedServiceId(qServiceTypeId);
      }

      try {
        const res = await fetch('/api/motorcycles');
        if (res.ok) {
          const json = await res.json();
          if (json.success && Array.isArray(json.data)) {
            setMotors(json.data);
            if (json.data.length > 0) {
              const matched = qMotorId
                ? json.data.find((m: MotorOption) => String(m.id) === qMotorId)
                : null;
              const target = matched ?? json.data[0];
              setSelectedMotorId(String(target.id));
              setOdometer(String(target.odometer));
            }
          }
        }
      } catch (e) {
        console.error('Failed to load motors:', e);
      } finally {
        setLoadingMotors(false);
      }
    }
    load();
  }, []);

  const selectedMotor = useMemo(
    () => motors.find((m) => String(m.id) === String(selectedMotorId)) ?? motors[0],
    [motors, selectedMotorId]
  );

  const selectedService = useMemo(
    () =>
      activeServiceTypes.find((s) => String(s.id) === String(selectedServiceId)) ?? activeServiceTypes[0],
    [activeServiceTypes, selectedServiceId]
  );

  const effectiveCost = costInput ?? String(selectedService?.defaultCost ?? 0);

  const computedNextDate = useMemo(() => {
    if (!selectedService) return serviceDate;
    return addDaysToIsoDate(serviceDate, selectedService.intervalDays);
  }, [serviceDate, selectedService]);

  const effectiveNextDate = customNextDate ?? computedNextDate;
  const nextTargetKm = (Number(odometer) || 0) + (selectedService?.intervalKm ?? 0);

  const isLockedAfterSave = savedRecord !== null;

  const handleSelectService = (serviceId: string) => {
    setSelectedServiceId(serviceId);
    setCustomNextDate(null);
    const found = activeServiceTypes.find((s) => String(s.id) === String(serviceId));
    if (found) {
      setCostInput(String(found.defaultCost));
    }
  };

  const handleStartNewEntry = () => {
    setSavedRecord(null);
    setSuccessModalOpen(false);
    if (defaultService) {
      setSelectedServiceId(String(defaultService.id));
      setCostInput(String(defaultService.defaultCost));
    } else {
      setCostInput(null);
    }
    if (selectedMotor) {
      setOdometer(String(selectedMotor.odometer));
    }
    setStatus('Selesai');
    setCustomNextDate(null);
    setDescription('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingRef.current || submitting || savedRecord || !selectedMotor || !selectedService) {
      return;
    }

    submittingRef.current = true;
    setSubmitting(true);

    try {
      const numericCost = Number(effectiveCost) || 0;
      const res = await fetch('/api/services', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          motorcycleId: selectedMotor.id,
          serviceTypeId: Number(selectedService.id),
          serviceDate,
          odometer: Number(odometer) || 0,
          mechanic,
          workshop,
          cost: numericCost,
          status,
          description,
          nextScheduleDate: effectiveNextDate,
        }),
      });

      const json = await res.json();
      if (json.success) {
        const recordSummary: SubmittedRecordSummary = {
          id: json.data?.recordNumber || `SRV-${Date.now().toString().slice(-4)}`,
          plateNumber: selectedMotor.plateNumber,
          motorName: selectedMotor.name,
          serviceType: selectedService.name,
          intervalKm: selectedService.intervalKm,
          intervalDays: selectedService.intervalDays,
          nextScheduleDate: effectiveNextDate,
          cost: numericCost,
          date: serviceDate,
        };
        setSavedRecord(recordSummary);
        setSubmittedRecords((prev) => [recordSummary, ...prev]);
        setSuccessModalOpen(true);
        await reloadMotors();
      } else {
        alert(json.error || 'Gagal menyimpan transaksi servis.');
      }
    } catch (err) {
      alert('Error koneksi: ' + (err as Error).message);
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-2xl font-bold tracking-tight text-[#171717]">Input Servis</h2>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            Catat pekerjaan servis armada. Data otomatis memperbarui status motor dan jadwal servis berikutnya.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/master-servis"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
          >
            <Settings2 className="h-3.5 w-3.5 text-slate-500" />
            Atur Master Servis
          </Link>
          <Link
            href="/riwayat-servis"
            className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
          >
            Lihat Riwayat Servis
          </Link>
        </div>
      </div>

      {savedRecord && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-900 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
            <div>
              <p className="font-semibold">
                Data servis {savedRecord.plateNumber} ({savedRecord.serviceType}) berhasil disimpan!
              </p>
              <p className="mt-0.5 text-emerald-700">
                No. Transaksi: <strong>{savedRecord.id}</strong> · Biaya:{' '}
                {formatRupiah(savedRecord.cost)} · Jadwal servis berikutnya:{' '}
                {formatDateID(savedRecord.nextScheduleDate)}. Form dikunci untuk mencegah duplikasi data.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleStartNewEntry}
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg g44-btn-gradient px-3.5 py-2 text-xs font-semibold text-white"
          >
            <Plus className="h-3.5 w-3.5" />
            Input Servis Baru
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <form
          onSubmit={handleSubmit}
          className="space-y-5 rounded-xl border border-neutral-200 bg-[#FDFDFD] p-6 shadow-sm lg:col-span-2"
        >
          <div className="flex flex-col gap-2 border-b border-slate-100 pb-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-base font-semibold text-[#171717]">Formulir Pekerjaan Servis</h3>
              <p className="mt-0.5 text-xs text-slate-500">
                Pilihan jenis servis dan interval perawatan diambil dari pengaturan Master Servis.
              </p>
            </div>
            {isLockedAfterSave && (
              <span className="inline-flex items-center gap-1.5 self-start rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
                <Lock className="h-3 w-3" />
                Tersimpan · Form Terkunci
              </span>
            )}
          </div>

          <fieldset disabled={isLockedAfterSave || submitting} className="space-y-5 disabled:opacity-75">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Pilih Motor Armada *
                </label>
                {loadingMotors ? (
                  <div className="flex h-10 items-center rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs text-slate-400">
                    Memuat data motor...
                  </div>
                ) : motors.length === 0 ? (
                  <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                    Belum ada motor di database. Silakan tambah di{' '}
                    <Link href="/master-motor" className="font-semibold underline">
                      Master Motor
                    </Link>
                    .
                  </div>
                ) : (
                  <select
                    value={selectedMotor?.id ? String(selectedMotor.id) : ''}
                    onChange={(e) => {
                      const nextId = e.target.value;
                      setSelectedMotorId(nextId);
                      const found = motors.find((m) => String(m.id) === String(nextId));
                      if (found) setOdometer(String(found.odometer));
                    }}
                    className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-800 focus:border-[#C00303] focus:outline-none disabled:cursor-not-allowed disabled:bg-slate-50"
                  >
                    {motors.map((motor) => (
                      <option key={motor.id} value={motor.id}>
                        {motor.plateNumber} — {motor.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Tanggal Servis *
                </label>
                <input
                  type="date"
                  required
                  value={serviceDate}
                  onChange={(e) => {
                    setServiceDate(e.target.value);
                    setCustomNextDate(null);
                  }}
                  className="h-10 w-full rounded-lg border border-slate-200 px-3 text-xs text-slate-800 focus:border-[#C00303] focus:outline-none disabled:cursor-not-allowed disabled:bg-slate-50"
                />
              </div>

              <div className="sm:col-span-2">
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-700">
                    Pilih Jenis Servis *
                  </label>
                  <Link
                    href="/master-servis"
                    className="text-[11px] font-medium text-[#C00303] hover:text-[#C00303]"
                  >
                    Kelola pilihan &amp; interval &rarr;
                  </Link>
                </div>

                {activeServiceTypes.length === 0 ? (
                  <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                    Belum ada jenis servis aktif di database. Silakan kelola di{' '}
                    <Link href="/master-servis" className="font-semibold underline">
                      Master Servis
                    </Link>
                    .
                  </div>
                ) : (
                  <>
                    <select
                      required
                      value={selectedService?.id ?? ''}
                      onChange={(e) => handleSelectService(e.target.value)}
                      className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-800 focus:border-[#C00303] focus:outline-none disabled:cursor-not-allowed disabled:bg-slate-50"
                    >
                      {activeServiceTypes.map((srv) => (
                        <option key={srv.id} value={srv.id}>
                          {srv.name} — Interval {formatNumber(srv.intervalKm)} km /{' '}
                          {srv.intervalDays} hari ({formatRupiah(srv.defaultCost)})
                        </option>
                      ))}
                    </select>

                    {selectedService && (
                      <div className="mt-2.5 grid grid-cols-1 gap-2 rounded-lg border border-red-100 bg-red-50/60 p-3 text-xs sm:grid-cols-2">
                        <div className="flex items-center gap-2 text-slate-700">
                          <Gauge className="h-4 w-4 shrink-0 text-[#C00303]" />
                          <span>
                            Interval KM:{' '}
                            <strong className="text-[#171717]">
                              Setiap {formatNumber(selectedService.intervalKm)} km
                            </strong>
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-slate-700">
                          <CalendarClock className="h-4 w-4 shrink-0 text-[#C00303]" />
                          <span>
                            Interval Waktu:{' '}
                            <strong className="text-[#171717]">
                              Setiap {selectedService.intervalDays} hari
                            </strong>
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-600 sm:col-span-2">
                          {selectedService.description}
                        </p>
                      </div>
                    )}
                  </>
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Odometer Saat Servis (km) *
                </label>
                <input
                  type="number"
                  required
                  min={0}
                  value={odometer}
                  onChange={(e) => setOdometer(e.target.value)}
                  className="h-10 w-full rounded-lg border border-slate-200 px-3 text-xs text-slate-800 focus:border-[#C00303] focus:outline-none disabled:cursor-not-allowed disabled:bg-slate-50"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Total Biaya (Rp) *
                </label>
                <input
                  type="number"
                  required
                  min={0}
                  step={5000}
                  value={effectiveCost}
                  onChange={(e) => setCostInput(e.target.value)}
                  className="h-10 w-full rounded-lg border border-slate-200 px-3 text-xs text-slate-800 focus:border-[#C00303] focus:outline-none disabled:cursor-not-allowed disabled:bg-slate-50"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">Mekanik</label>
                <input
                  type="text"
                  value={mechanic}
                  onChange={(e) => setMechanic(e.target.value)}
                  className="h-10 w-full rounded-lg border border-slate-200 px-3 text-xs text-slate-800 focus:border-[#C00303] focus:outline-none disabled:cursor-not-allowed disabled:bg-slate-50"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Bengkel Pelaksana
                </label>
                <input
                  type="text"
                  value={workshop}
                  onChange={(e) => setWorkshop(e.target.value)}
                  className="h-10 w-full rounded-lg border border-slate-200 px-3 text-xs text-slate-800 focus:border-[#C00303] focus:outline-none disabled:cursor-not-allowed disabled:bg-slate-50"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Status Pekerjaan
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as ServiceRecordStatus)}
                  className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-800 focus:border-[#C00303] focus:outline-none disabled:cursor-not-allowed disabled:bg-slate-50"
                >
                  <option value="Selesai">Selesai</option>
                  <option value="Proses">Proses</option>
                  <option value="Menunggu Sparepart">Menunggu Sparepart</option>
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Jadwal Servis Berikutnya (Otomatis dari Interval)
                </label>
                <input
                  type="date"
                  value={effectiveNextDate}
                  onChange={(e) => setCustomNextDate(e.target.value)}
                  className="h-10 w-full rounded-lg border border-slate-200 px-3 text-xs text-slate-800 focus:border-[#C00303] focus:outline-none disabled:cursor-not-allowed disabled:bg-slate-50"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Catatan Tambahan / Penggantian Sparepart
              </label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Contoh: Tambah penggantian busi dan cek tekanan angin ban..."
                className="w-full rounded-lg border border-slate-200 p-3 text-xs text-slate-800 placeholder:text-slate-400 focus:border-[#C00303] focus:outline-none disabled:cursor-not-allowed disabled:bg-slate-50"
              />
            </div>
          </fieldset>

          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-4">
            {isLockedAfterSave ? (
              <button
                type="button"
                onClick={handleStartNewEntry}
                className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-xs font-semibold text-[#C00303] hover:bg-red-50"
              >
                <Plus className="h-3.5 w-3.5" />
                Input Servis Baru
              </button>
            ) : (
              <button
                type="button"
                disabled={submitting}
                onClick={handleStartNewEntry}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </button>
            )}

            <button
              type="submit"
              disabled={submitting || isLockedAfterSave || !selectedService || motors.length === 0}
              className={`inline-flex items-center gap-1.5 rounded-lg px-5 py-2 text-xs font-semibold text-white shadow-sm transition-colors disabled:cursor-not-allowed ${
                isLockedAfterSave
                  ? 'bg-emerald-600 opacity-90'
                  : 'g44-btn-gradient disabled:opacity-50'
              }`}
            >
              {isLockedAfterSave ? (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Sudah Disimpan
                </>
              ) : (
                <>
                  <Save className="h-3.5 w-3.5" />
                  {submitting ? 'Menyimpan...' : 'Simpan ke Database'}
                </>
              )}
            </button>
          </div>
        </form>

        {/* Live Preview Side Card */}
        <aside className="space-y-4">
          <div className="rounded-xl border border-neutral-200 bg-[#FDFDFD] p-5 shadow-sm">
            <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-red-50 text-[#C00303]">
                <Wrench className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-[#171717]">Ringkasan Input</h3>
                <p className="text-[11px] text-slate-500">Pratinjau &amp; kalkulasi interval</p>
              </div>
            </div>

            <dl className="mt-4 space-y-2.5 text-xs">
              <div className="flex justify-between">
                <dt className="text-slate-500">Unit</dt>
                <dd className="font-semibold text-[#171717]">{selectedMotor?.plateNumber ?? '-'}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Model</dt>
                <dd className="font-medium text-slate-700">{selectedMotor?.name ?? '-'}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Jenis Servis</dt>
                <dd className="font-semibold text-[#171717]">{selectedService?.name ?? '-'}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Odometer Kini</dt>
                <dd className="font-medium text-slate-700">
                  {formatNumber(Number(odometer) || 0)} km
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Target KM Berikutnya</dt>
                <dd className="font-semibold text-[#C00303]">
                  {formatNumber(nextTargetKm)} km
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Jadwal Berikutnya</dt>
                <dd className="font-semibold text-slate-800">
                  {formatDateID(effectiveNextDate)}
                </dd>
              </div>
              <div className="flex justify-between border-t border-slate-100 pt-2.5">
                <dt className="font-medium text-slate-600">Estimasi Biaya</dt>
                <dd className="text-sm font-bold text-[#C00303]">
                  {formatRupiah(Number(effectiveCost) || 0)}
                </dd>
              </div>
            </dl>
          </div>

          {submittedRecords.length > 0 && (
            <div className="rounded-xl border border-neutral-200 bg-[#FDFDFD] p-5 shadow-sm">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Tercatat pada Sesi Ini
              </h4>
              <ul className="mt-3 space-y-2">
                {submittedRecords.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-slate-800">{item.plateNumber}</p>
                      <p className="text-[11px] text-slate-500">{item.serviceType}</p>
                    </div>
                    <span className="font-semibold text-[#C00303]">{formatRupiah(item.cost)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </aside>
      </div>

      {/* Alert Modal Berhasil Simpan */}
      <Modal
        open={successModalOpen && Boolean(savedRecord)}
        onClose={() => setSuccessModalOpen(false)}
        title="Data Servis Berhasil Disimpan"
        subtitle="Transaksi telah tercatat ke database sistem"
      >
        {savedRecord && (
          <div className="space-y-4 text-xs">
            <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-900">
              <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-emerald-600" />
              <div className="space-y-1">
                <p className="text-sm font-bold text-emerald-950">
                  Simpan Berhasil · {savedRecord.id}
                </p>
                <p className="text-emerald-800">
                  Data servis untuk <strong>{savedRecord.plateNumber}</strong> ({savedRecord.motorName})
                  telah berhasil disimpan. Tombol simpan dikunci agar tidak terjadi data ganda.
                </p>
              </div>
            </div>

            <dl className="grid grid-cols-2 gap-3">
              <div className="rounded-lg border border-slate-100 p-3">
                <dt className="text-[11px] uppercase text-slate-400">Jenis Servis</dt>
                <dd className="mt-0.5 font-semibold text-slate-800">{savedRecord.serviceType}</dd>
              </div>
              <div className="rounded-lg border border-slate-100 p-3">
                <dt className="text-[11px] uppercase text-slate-400">Total Biaya</dt>
                <dd className="mt-0.5 font-bold text-[#C00303]">{formatRupiah(savedRecord.cost)}</dd>
              </div>
              <div className="rounded-lg border border-slate-100 p-3">
                <dt className="text-[11px] uppercase text-slate-400">Tanggal Servis</dt>
                <dd className="mt-0.5 font-semibold text-slate-800">{formatDateID(savedRecord.date)}</dd>
              </div>
              <div className="rounded-lg border border-slate-100 p-3">
                <dt className="text-[11px] uppercase text-slate-400">Jadwal Berikutnya</dt>
                <dd className="mt-0.5 font-semibold text-slate-800">
                  {formatDateID(savedRecord.nextScheduleDate)}
                </dd>
              </div>
            </dl>

            <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-3">
              <Link
                href="/riwayat-servis"
                className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 font-semibold text-slate-700 hover:bg-slate-50"
              >
                Lihat Riwayat
              </Link>
              <button
                type="button"
                onClick={handleStartNewEntry}
                className="inline-flex items-center gap-1.5 rounded-lg g44-btn-gradient px-4 py-2 font-semibold text-white"
              >
                <Plus className="h-3.5 w-3.5" />
                Input Servis Baru
              </button>
              <button
                type="button"
                onClick={() => setSuccessModalOpen(false)}
                className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 font-medium text-slate-600 hover:bg-slate-100"
              >
                Tutup
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
