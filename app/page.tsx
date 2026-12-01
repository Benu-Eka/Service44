'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertOctagon,
  Bike,
  CheckCircle2,
  Clock3,
  PauseCircle,
  Plus,
  Wrench,
} from 'lucide-react';
import { StatCard } from '@/components/StatCard';
import { ServiceChart } from '@/components/ServiceChart';
import { RecentServices } from '@/components/RecentServices';
import { UpcomingServices } from '@/components/UpcomingServices';
import { useAuth } from '@/components/AuthContext';
import {
  type Motorcycle,
  type ServiceRecord,
  type MonthlyServiceCost,
} from '@/lib/demoData';

interface DashboardData {
  kpi: {
    totalMotors: number;
    activeMotors: number;
    inactiveMotors: number;
    overdueMotors: number;
    soonMotors: number;
    currentMonthServices: number;
  };
  monthlyCosts: MonthlyServiceCost[];
  recentServices: ServiceRecord[];
  attentionMotors: Motorcycle[];
}

export default function DashboardPage() {
  const { canEditOperational } = useAuth();
  const [data, setData] = useState<DashboardData | null>(null);

  useEffect(() => {
    async function loadDashboard() {
      try {
        const res = await fetch('/api/dashboard');
        if (res.ok) {
          const json = await res.json();
          if (json.success && json.data) {
            const raw = json.data;
            setData({
              kpi: raw.kpi,
              monthlyCosts: Array.isArray(raw.monthlyCosts) ? raw.monthlyCosts : [],
              recentServices: Array.isArray(raw.recentServices)
                ? raw.recentServices.map((r: {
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
                  }) => ({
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
                    status: r.status as 'Selesai' | 'Proses' | 'Menunggu Sparepart',
                    nextScheduleDate: r.nextScheduleDate ? r.nextScheduleDate.split('T')[0] : '',
                    isDemo: true,
                  }))
                : [],
              attentionMotors: Array.isArray(raw.attentionMotors)
                ? raw.attentionMotors.map((m: {
                    key: string;
                    motorcycleId: number;
                    plateNumber: string;
                    motorName: string;
                    brand: string;
                    year: number;
                    currentOdometer: number;
                    assignedArea: string;
                    serviceTypeName: string;
                    lastServiceDate: string | null;
                    nextServiceDate: string | null;
                    scheduleStatus: string;
                  }) => ({
                    id: m.key || `MTR-${String(m.motorcycleId).padStart(3, '0')}`,
                    plateNumber: m.plateNumber,
                    name: m.motorName,
                    brand: m.brand || 'Honda',
                    year: m.year || 2023,
                    odometer: m.currentOdometer ?? 0,
                    unitStatus: 'Aktif' as const,
                    serviceStatus:
                      m.scheduleStatus === 'Segera Servis'
                        ? 'Segera Servis'
                        : m.scheduleStatus === 'Terlambat'
                          ? 'Terlambat'
                          : 'Aman',
                    nextServiceType: m.serviceTypeName || 'Servis Berkala',
                    nextServiceDate: m.nextServiceDate || '',
                    lastServiceDate: m.lastServiceDate || '',
                    assignedArea: m.assignedArea || 'Operasional Pusat',
                    isDemo: true,
                  }))
                : [],
            });
          }
        }
      } catch (e) {
        console.warn('Failed to load dashboard from API:', e);
      }
    }
    loadDashboard();
  }, []);

  const totalMotors = data?.kpi.totalMotors ?? 0;
  const activeMotors = data?.kpi.activeMotors ?? 0;
  const inactiveMotors = data?.kpi.inactiveMotors ?? 0;
  const currentMonthServices = data?.kpi.currentMonthServices ?? 0;
  const soonMotors = data?.kpi.soonMotors ?? 0;
  const overdueMotors = data?.kpi.overdueMotors ?? 0;

  return (
    <div className="space-y-6">
      {/* Page Heading */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-2xl font-bold tracking-tight text-[#171717]">
              Dashboard GARASI44
            </h2>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            Ringkasan kondisi armada dan operasional servis.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/master-motor"
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm transition-colors hover:bg-slate-50"
          >
            <Bike className="h-4 w-4 text-slate-500" />
            Data Armada
          </Link>
          {canEditOperational && (
            <Link
              href="/input-servis"
              className="inline-flex items-center gap-2 rounded-lg g44-btn-gradient px-4 py-2 text-xs font-semibold text-white shadow-sm transition-colors"
            >
              <Plus className="h-4 w-4" />
              Input Servis Baru
            </Link>
          )}
        </div>
      </div>

      {/* 6 KPI Stat Cards */}
      <section aria-label="Ringkasan Statistik Armada">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <StatCard
            title="Total Motor"
            value={`${totalMotors} unit`}
            caption="Seluruh armada terdaftar"
            icon={Bike}
            tone="navy"
          />
          <StatCard
            title="Motor Aktif"
            value={`${activeMotors} unit`}
            caption="Siap beroperasi di lapangan"
            icon={CheckCircle2}
            tone="green"
          />
          <StatCard
            title="Motor Tidak Aktif"
            value={`${inactiveMotors} unit`}
            caption="Sedang nonaktif / cadangan garasi"
            icon={PauseCircle}
            tone="slate"
          />
          <StatCard
            title="Servis Bulan Ini"
            value={`${currentMonthServices} pekerjaan`}
            caption="Akumulasi servis bulan berjalan"
            icon={Wrench}
            tone="blue"
          />
          <StatCard
            title="Servis Mendekati Jadwal"
            value={`${soonMotors} unit`}
            caption="Jatuh tempo dalam 7 hari ke depan"
            icon={Clock3}
            tone="yellow"
          />
          <StatCard
            title="Servis Terlambat"
            value={`${overdueMotors} unit`}
            caption="Memerlukan penanganan segera"
            icon={AlertOctagon}
            tone="red"
          />
        </div>
      </section>

      {/* Operational Cost Chart + Monthly Summary */}
      <ServiceChart data={data?.monthlyCosts} />

      {/* Operational Tables */}
      <div className="grid grid-cols-1 gap-6">
        <RecentServices records={data?.recentServices} />
        <UpcomingServices motorcycles={data?.attentionMotors} />
      </div>
    </div>
  );
}
