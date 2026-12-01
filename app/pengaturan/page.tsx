'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { AlertTriangle, CheckCircle2, Save, Trash2 } from 'lucide-react';
import { Modal } from '@/components/Modal';

export default function PengaturanPage() {
  const [appName, setAppName] = useState('GARASI44');
  const [orgName, setOrgName] = useState('Operasional Armada GARASI44');
  const [intervalKm, setIntervalKm] = useState('2500');
  const [intervalDays, setIntervalDays] = useState('60');
  const [reminderLeadDays, setReminderLeadDays] = useState('7');
  const [emailAlerts, setEmailAlerts] = useState(true);
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [resetMessage, setResetMessage] = useState<string | null>(null);

  useEffect(() => {
    async function loadSettings() {
      try {
        setLoading(true);
        const res = await fetch('/api/settings');
        if (res.ok) {
          const json = await res.json();
          if (json.success && json.data) {
            setAppName(json.data.appName || 'GARASI44');
            setOrgName(json.data.orgName || 'Operasional Armada GARASI44');
            setIntervalKm(String(json.data.defaultIntervalKm || 2500));
            setIntervalDays(String(json.data.defaultIntervalDays || 60));
            setReminderLeadDays(String(json.data.reminderLeadDays || 7));
            setEmailAlerts(json.data.alertsEnabled ?? true);
          }
        }
      } catch (e) {
        console.warn('Failed to load settings from API:', e);
      } finally {
        setLoading(false);
      }
    }
    loadSettings();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      const res = await fetch('/api/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          appName,
          orgName,
          defaultIntervalKm: Number(intervalKm),
          defaultIntervalDays: Number(intervalDays),
          reminderLeadDays: Number(reminderLeadDays),
          alertsEnabled: emailAlerts,
        }),
      });
      if (res.ok) {
        setSaved(true);
      }
    } catch (err) {
      alert('Gagal menyimpan pengaturan: ' + (err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetFleetData = async () => {
    try {
      setResetting(true);
      const res = await fetch('/api/reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'partial' }),
      });
      const json = await res.json();
      if (json.success) {
        setResetMessage(
          json.message ||
            'Seluruh data motor dan riwayat servis berhasil dikosongkan. Anda dapat langsung menginput data real.'
        );
        setResetModalOpen(false);
      } else {
        alert(json.message || 'Gagal menghapus data.');
      }
    } catch (err) {
      alert('Error koneksi: ' + (err as Error).message);
    } finally {
      setResetting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center gap-2">
          <h2 className="text-2xl font-bold tracking-tight text-[#171717]">Pengaturan</h2>
        </div>
        <p className="mt-1 text-sm text-slate-500">
          Konfigurasi dasar aplikasi dan parameter pengingat jadwal servis armada.
        </p>
      </div>

      {saved && (
        <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            <span>Pengaturan aplikasi berhasil disimpan.</span>
          </div>
          <button
            type="button"
            onClick={() => setSaved(false)}
            className="font-semibold underline hover:no-underline"
          >
            Tutup
          </button>
        </div>
      )}

      <form
        onSubmit={handleSave}
        className="max-w-3xl space-y-6 rounded-xl border border-neutral-200 bg-[#FDFDFD] p-6 shadow-sm"
      >
        <div className="border-b border-slate-100 pb-3">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-base font-semibold text-[#171717]">
                Identitas &amp; Interval Servis Default
              </h3>
              <p className="mt-0.5 text-xs text-slate-500">
                Atur standar umum. Interval khusus per jenis servis diatur di Master Servis.
              </p>
            </div>
            <Link
              href="/master-servis"
              className="text-xs font-semibold text-[#C00303] hover:text-[#C00303]"
            >
              Buka Master Servis &rarr;
            </Link>
          </div>
        </div>

        {loading ? (
          <div className="py-8 text-center text-xs text-slate-500">
            Memuat konfigurasi aplikasi dari database...
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Nama Aplikasi
                </label>
                <input
                  type="text"
                  value={appName}
                  onChange={(e) => setAppName(e.target.value)}
                  className="h-10 w-full rounded-lg border border-slate-200 px-3 text-xs text-slate-800 focus:border-[#C00303] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Unit / Pengelola Armada
                </label>
                <input
                  type="text"
                  value={orgName}
                  onChange={(e) => setOrgName(e.target.value)}
                  className="h-10 w-full rounded-lg border border-slate-200 px-3 text-xs text-slate-800 focus:border-[#C00303] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Interval Servis Standar (km)
                </label>
                <input
                  type="number"
                  value={intervalKm}
                  onChange={(e) => setIntervalKm(e.target.value)}
                  className="h-10 w-full rounded-lg border border-slate-200 px-3 text-xs text-slate-800 focus:border-[#C00303] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Interval Servis Maksimal (hari)
                </label>
                <input
                  type="number"
                  value={intervalDays}
                  onChange={(e) => setIntervalDays(e.target.value)}
                  className="h-10 w-full rounded-lg border border-slate-200 px-3 text-xs text-slate-800 focus:border-[#C00303] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Peringatan Sebelum Jatuh Tempo (hari)
                </label>
                <input
                  type="number"
                  value={reminderLeadDays}
                  onChange={(e) => setReminderLeadDays(e.target.value)}
                  className="h-10 w-full rounded-lg border border-slate-200 px-3 text-xs text-slate-800 focus:border-[#C00303] focus:outline-none"
                />
              </div>
            </div>

            <label className="flex items-center gap-3 rounded-lg border border-slate-100 bg-slate-50/70 p-3.5 text-xs">
              <input
                type="checkbox"
                checked={emailAlerts}
                onChange={(e) => setEmailAlerts(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-[#C00303] focus:ring-blue-500"
              />
              <div>
                <span className="font-semibold text-slate-800">Aktifkan Pengingat Jadwal Servis</span>
                <p className="text-slate-500">
                  Tampilkan notifikasi otomatis untuk unit berstatus Segera Servis dan Terlambat.
                </p>
              </div>
            </label>

            <div className="flex items-center justify-between border-t border-slate-100 pt-4">
              <span className="text-xs text-slate-500">
                Pengaturan tersimpan ke sistem database.
              </span>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-1.5 rounded-lg g44-btn-gradient px-5 py-2 text-xs font-semibold text-white shadow-sm disabled:opacity-50"
              >
                <Save className="h-3.5 w-3.5" />
                {submitting ? 'Menyimpan...' : 'Simpan Pengaturan'}
              </button>
            </div>
          </>
        )}
      </form>

      {resetMessage && (
        <div className="flex max-w-3xl items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            <span>{resetMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setResetMessage(null)}
            className="font-semibold underline hover:no-underline"
          >
            Tutup
          </button>
        </div>
      )}

      <section className="max-w-3xl rounded-xl border border-rose-200/80 bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-base font-semibold text-[#171717]">
              Pembersihan Data Armada &amp; Riwayat Servis
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-500">
              Kosongkan seluruh data unit motor dan riwayat servis saat akan beralih dari data awal
              ke data operasional real. Data <strong className="text-slate-700">Master Servis</strong>,{' '}
              <strong className="text-slate-700">Pengguna</strong>, dan{' '}
              <strong className="text-slate-700">Pengaturan</strong> tetap dipertahankan.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setResetModalOpen(true)}
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-rose-300 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-100"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Hapus Data Motor &amp; Servis
          </button>
        </div>
      </section>

      <Modal
        open={resetModalOpen}
        onClose={() => !resetting && setResetModalOpen(false)}
        title="Konfirmasi Hapus Data Motor & Servis"
        subtitle="Tindakan ini tidak dapat dibatalkan"
      >
        <div className="space-y-4 text-xs">
          <div className="flex items-start gap-3 rounded-lg border border-rose-200 bg-rose-50 p-3.5 text-rose-800">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
            <div className="space-y-1">
              <p className="font-semibold">Seluruh data motor dan riwayat servis akan dihapus permanen.</p>
              <p className="text-rose-700">
                Setelah proses ini selesai, Anda bisa mulai menambahkan unit motor dan catatan servis
                real melalui menu Master Motor dan Input Servis.
              </p>
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
            <button
              type="button"
              disabled={resetting}
              onClick={() => setResetModalOpen(false)}
              className="rounded-lg border border-slate-200 px-3.5 py-2 font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50"
            >
              Batal
            </button>
            <button
              type="button"
              disabled={resetting}
              onClick={handleResetFleetData}
              className="rounded-lg bg-rose-600 px-4 py-2 font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
            >
              {resetting ? 'Menghapus...' : 'Ya, Hapus Semua Data Motor & Servis'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
