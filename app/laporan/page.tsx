'use client';

import React, { useEffect, useState } from 'react';
import { Calculator, Download, FileSpreadsheet, TrendingUp, Wallet, Wrench } from 'lucide-react';
import { ServiceChart } from '@/components/ServiceChart';
import { StatCard } from '@/components/StatCard';
import { type MonthlyServiceCost } from '@/lib/demoData';
import { formatRupiah } from '@/lib/formatters';
import { exportToExcel } from '@/lib/excelExport';

interface CategorySummaryItem {
  category: string;
  count: number;
  total: number;
}

export default function LaporanPage() {
  const [monthlyCosts, setMonthlyCosts] = useState<MonthlyServiceCost[]>([]);
  const [categorySummary, setCategorySummary] = useState<CategorySummaryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [exportingExcel, setExportingExcel] = useState(false);

  useEffect(() => {
    async function loadReports() {
      try {
        const res = await fetch('/api/reports');
        if (res.ok) {
          const json = await res.json();
          if (json.success && json.data) {
            setMonthlyCosts(json.data.monthlyCosts ?? []);
            setCategorySummary(json.data.categorySummary ?? []);
          }
        }
      } catch (e) {
        console.warn('Failed to load reports from API:', e);
      } finally {
        setLoading(false);
      }
    }
    loadReports();
  }, []);

  const sixMonthTotal = monthlyCosts.reduce((sum, m) => sum + m.totalCost, 0);
  const sixMonthJobs = monthlyCosts.reduce((sum, m) => sum + m.motorCount, 0);
  const avgMonthlyCost =
    monthlyCosts.length > 0 ? Math.round(sixMonthTotal / monthlyCosts.length) : 0;
  const avgPerJob = sixMonthJobs > 0 ? Math.round(sixMonthTotal / sixMonthJobs) : 0;

  const handleDownloadReport = () => {
    const header = ['Bulan', 'Jumlah Servis', 'Total Biaya', 'Rata-rata Biaya'];
    const rows = monthlyCosts.map((m) => [
      m.fullMonth,
      String(m.motorCount),
      String(m.totalCost),
      String(m.avgCost),
    ]);
    const csv = [header, ...rows].map((r) => r.map((c) => `"${c}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'laporan-biaya-servis-garasi44.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleExportExcel = async () => {
    try {
      setExportingExcel(true);
      let detailRows: Array<Record<string, string | number>> = [];
      const res = await fetch('/api/services?pageSize=200');
      if (res.ok) {
        const json = await res.json();
        const records = json.data?.records ?? [];
        detailRows = records.map(
          (r: {
            recordNumber: string;
            serviceDate: string;
            odometer: number;
            mechanic: string;
            workshop: string;
            cost: number;
            status: string;
            nextScheduleDate: string | null;
            motorcycle?: { plateNumber: string; name: string };
            serviceType?: { name: string };
          }) => ({
            'No. Transaksi': r.recordNumber,
            'Tanggal Servis': r.serviceDate ? r.serviceDate.split('T')[0] : '-',
            'Nomor Polisi': r.motorcycle?.plateNumber || '-',
            'Nama Motor': r.motorcycle?.name || '-',
            'Jenis Servis': r.serviceType?.name || '-',
            'Odometer (km)': r.odometer,
            Mekanik: r.mechanic || '-',
            Bengkel: r.workshop || '-',
            'Biaya (Rp)': r.cost,
            Status: r.status === 'Menunggu_Sparepart' ? 'Menunggu Sparepart' : r.status,
            'Jadwal Berikutnya': r.nextScheduleDate ? r.nextScheduleDate.split('T')[0] : '-',
          })
        );
      }

      exportToExcel('laporan-biaya-servis-garasi44.xlsx', [
        {
          name: 'Rekap Bulanan',
          rows: monthlyCosts.map((m) => ({
            Bulan: m.fullMonth,
            'Jumlah Servis': m.motorCount,
            'Total Biaya (Rp)': m.totalCost,
            'Rata-rata Biaya (Rp)': m.avgCost,
          })),
        },
        {
          name: 'Jenis Servis',
          rows: categorySummary.map((item) => ({
            'Jenis Servis': item.category,
            'Jumlah Pekerjaan': item.count,
            'Total Biaya (Rp)': item.total,
          })),
        },
        {
          name: 'Rincian Transaksi',
          rows: detailRows,
        },
      ]);
    } finally {
      setExportingExcel(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-2xl font-bold tracking-tight text-[#171717]">Laporan Biaya</h2>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            Ringkasan pengeluaran perawatan armada motor selama periode 6 bulan terakhir.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleDownloadReport}
            disabled={monthlyCosts.length === 0}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={handleExportExcel}
            disabled={exportingExcel || (monthlyCosts.length === 0 && categorySummary.length === 0)}
            className="inline-flex items-center justify-center gap-2 rounded-lg g44-btn-gradient px-4 py-2 text-xs font-semibold text-white shadow-sm disabled:cursor-not-allowed disabled:opacity-50"
          >
            <FileSpreadsheet className="h-4 w-4" />
            {exportingExcel ? 'Menyiapkan...' : 'Export Excel (.xlsx)'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Biaya (6 Bulan)"
          value={formatRupiah(sixMonthTotal)}
          caption="Akumulasi 6 bulan terakhir"
          icon={Wallet}
          tone="navy"
        />
        <StatCard
          title="Rata-rata / Bulan"
          value={formatRupiah(avgMonthlyCost)}
          caption="Pengeluaran servis bulanan"
          icon={TrendingUp}
          tone="blue"
        />
        <StatCard
          title="Total Pekerjaan"
          value={`${sixMonthJobs} servis`}
          caption="Akumulasi 6 bulan terakhir"
          icon={Wrench}
          tone="green"
        />
        <StatCard
          title="Rata-rata / Pekerjaan"
          value={formatRupiah(avgPerJob)}
          caption="Estimasi biaya per pekerjaan servis"
          icon={Calculator}
          tone="yellow"
        />
      </div>

      <ServiceChart data={monthlyCosts} />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-neutral-200 bg-[#FDFDFD] p-5 shadow-sm">
          <h3 className="text-base font-semibold text-[#171717]">Rekap Biaya Bulanan</h3>
          <p className="mt-0.5 text-xs text-slate-500">Rincian biaya servis per bulan.</p>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 font-semibold uppercase text-slate-500">
                  <th className="px-3 py-2.5">Bulan</th>
                  <th className="px-3 py-2.5">Jumlah Servis</th>
                  <th className="px-3 py-2.5">Total Biaya</th>
                  <th className="px-3 py-2.5">Rata-rata</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={4} className="px-3 py-6 text-center text-slate-500">
                      Memuat laporan bulanan...
                    </td>
                  </tr>
                ) : monthlyCosts.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-3 py-6 text-center text-slate-500">
                      Belum ada data transaksi servis dalam 6 bulan terakhir.
                    </td>
                  </tr>
                ) : (
                  monthlyCosts.map((m) => (
                    <tr key={m.fullMonth} className="hover:bg-slate-50/70">
                      <td className="px-3 py-2.5 font-semibold text-slate-800">{m.fullMonth}</td>
                      <td className="px-3 py-2.5 text-slate-600">{m.motorCount} servis</td>
                      <td className="px-3 py-2.5 font-semibold text-[#171717]">
                        {formatRupiah(m.totalCost)}
                      </td>
                      <td className="px-3 py-2.5 text-slate-600">{formatRupiah(m.avgCost)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className="rounded-xl border border-neutral-200 bg-[#FDFDFD] p-5 shadow-sm">
          <h3 className="text-base font-semibold text-[#171717]">Distribusi Jenis Servis</h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Berdasarkan data seluruh transaksi servis tercatat.
          </p>
          <div className="mt-4 space-y-3">
            {loading ? (
              <p className="py-6 text-center text-xs text-slate-500">Memuat distribusi jenis servis...</p>
            ) : categorySummary.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-500">
                Belum ada transaksi servis tercatat.
              </p>
            ) : (
              categorySummary.map((item) => (
                <div
                  key={item.category}
                  className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50/70 px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <p className="font-semibold text-slate-800">{item.category}</p>
                    <p className="text-[11px] text-slate-500">{item.count} pekerjaan</p>
                  </div>
                  <span className="font-bold text-[#C00303]">{formatRupiah(item.total)}</span>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
