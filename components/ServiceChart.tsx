'use client';

import React, { useState, useSyncExternalStore } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart2, TrendingUp, Bike, Wallet, Calculator } from 'lucide-react';
import { type MonthlyServiceCost } from '@/lib/demoData';
import { formatCompactRupiah, formatRupiah } from '@/lib/formatters';

interface ServiceChartProps {
  data?: MonthlyServiceCost[];
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{
    payload: MonthlyServiceCost;
  }>;
}

function ChartTooltip({ active, payload }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0].payload;
  return (
    <div className="rounded-lg border border-neutral-200 bg-[#FDFDFD] p-3 shadow-lg">
      <p className="text-xs font-semibold text-[#171717]">{item.fullMonth}</p>
      <p className="mt-1 text-sm font-bold text-[#C00303]">{formatRupiah(item.totalCost)}</p>
      <p className="mt-0.5 text-[11px] text-neutral-500">
        {item.motorCount} pekerjaan servis · Rata-rata {formatRupiah(item.avgCost)}
      </p>
    </div>
  );
}

const emptySubscribe = () => () => {};

export function ServiceChart({ data = [] }: ServiceChartProps) {
  const [chartType, setChartType] = useState<'bar' | 'line'>('bar');
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const currentMonth = data[data.length - 1];
  const prevMonth = data[data.length - 2];
  const diffPercent =
    currentMonth && prevMonth && prevMonth.totalCost > 0
      ? Math.round(((currentMonth.totalCost - prevMonth.totalCost) / prevMonth.totalCost) * 100)
      : 0;

  return (
    <section className="rounded-xl border border-neutral-200 bg-[#FDFDFD] p-5 shadow-sm">
      <div className="flex flex-col gap-3 border-b border-neutral-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-base font-semibold text-[#171717]">Biaya Servis Bulanan</h2>
          </div>
          <p className="mt-0.5 text-xs text-neutral-500">
            Tren pengeluaran operasional servis armada selama 6 bulan terakhir.
          </p>
        </div>

        <div className="inline-flex self-start rounded-lg border border-neutral-200 bg-[#F5F5F5] p-1">
          <button
            type="button"
            onClick={() => setChartType('bar')}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
              chartType === 'bar'
                ? 'bg-[#FDFDFD] text-[#C00303] shadow-sm'
                : 'text-neutral-500 hover:text-[#171717]'
            }`}
          >
            <BarChart2 className="h-3.5 w-3.5" />
            Batang
          </button>
          <button
            type="button"
            onClick={() => setChartType('line')}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
              chartType === 'line'
                ? 'bg-[#FDFDFD] text-[#C00303] shadow-sm'
                : 'text-neutral-500 hover:text-[#171717]'
            }`}
          >
            <TrendingUp className="h-3.5 w-3.5" />
            Garis
          </button>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Chart Area */}
        <div className="h-72 w-full lg:col-span-2">
          {!mounted ? (
            <div className="flex h-full w-full items-center justify-center rounded-lg bg-slate-50 text-xs text-slate-400">
              Memuat grafik biaya servis...
            </div>
          ) : data.length === 0 ? (
            <div className="flex h-full w-full flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50/70 px-4 text-center">
              <p className="text-xs font-semibold text-slate-600">Belum ada data biaya servis bulanan</p>
              <p className="mt-1 text-[11px] text-slate-400">
                Grafik akan otomatis terisi setelah ada catatan servis di sistem.
              </p>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              {chartType === 'bar' ? (
                <BarChart data={data} margin={{ top: 10, right: 12, left: 4, bottom: 0 }}>
                  <defs>
                    <linearGradient id="g44BarGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#C00303" />
                      <stop offset="100%" stopColor="#171717" />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis
                    dataKey="month"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: '#64748b', fontSize: 12 }}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    width={76}
                    tickFormatter={(val: number) => formatCompactRupiah(val)}
                    tick={{ fill: '#64748b', fontSize: 12 }}
                  />
                  <Tooltip content={<ChartTooltip />} cursor={{ fill: '#f5f5f5' }} />
                  <Bar
                    dataKey="totalCost"
                    fill="url(#g44BarGradient)"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={44}
                  />
                </BarChart>
              ) : (
                <LineChart data={data} margin={{ top: 10, right: 12, left: 4, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e5e5" />
                  <XAxis
                    dataKey="month"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: '#737373', fontSize: 12 }}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    width={76}
                    tickFormatter={(val: number) => formatCompactRupiah(val)}
                    tick={{ fill: '#737373', fontSize: 12 }}
                  />
                  <Tooltip content={<ChartTooltip />} />
                  <Line
                    type="monotone"
                    dataKey="totalCost"
                    stroke="#C00303"
                    strokeWidth={3}
                    dot={{ r: 4, fill: '#C00303', strokeWidth: 2, stroke: '#fdfdfd' }}
                    activeDot={{ r: 6 }}
                  />
                </LineChart>
              )}
            </ResponsiveContainer>
          )}
        </div>

        {/* Summary Panel */}
        <div className="flex flex-col justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/80 p-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Ringkasan {currentMonth?.fullMonth || 'Bulan Ini'}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">
              {diffPercent >= 0 ? `+${diffPercent}%` : `${diffPercent}%`} dibanding bulan lalu
            </p>
          </div>

          <div className="space-y-3">
            <div className="rounded-lg border border-neutral-200 bg-[#FDFDFD] p-3.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-neutral-500">Total Biaya Bulan Ini</span>
                <Wallet className="h-4 w-4 text-[#C00303]" />
              </div>
              <p className="mt-1.5 text-lg font-bold text-[#171717]">
                {formatRupiah(currentMonth?.totalCost ?? 0)}
              </p>
            </div>

            <div className="rounded-lg border border-neutral-200 bg-[#FDFDFD] p-3.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">Jumlah Motor Diservis</span>
                <Bike className="h-4 w-4 text-emerald-600" />
              </div>
              <p className="mt-1.5 text-lg font-bold text-[#171717]">
                {currentMonth?.motorCount ?? 0} unit
              </p>
            </div>

            <div className="rounded-lg border border-neutral-200 bg-[#FDFDFD] p-3.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">Rata-rata Biaya Servis</span>
                <Calculator className="h-4 w-4 text-slate-700" />
              </div>
              <p className="mt-1.5 text-lg font-bold text-[#171717]">
                {formatRupiah(currentMonth?.avgCost ?? 0)}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
