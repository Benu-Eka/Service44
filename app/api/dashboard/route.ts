import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { ok, serverError } from '@/lib/apiResponse';
import { requireRole } from '@/lib/serverAuth';
import { computeFleetSchedules } from '@/lib/scheduleService';

// GET /api/dashboard — Aggregate KPIs synced with per-service-type schedules
export async function GET(request: NextRequest) {
  const auth = await requireRole(request, ['Super Admin', 'Admin Operasional', 'Mekanik']);
  if (auth.response) return auth.response;

  try {
    const [
      totalMotors,
      activeMotors,
      inactiveMotors,
      currentMonthServices,
      monthlyCosts,
      recentServices,
      scheduleData,
    ] = await Promise.all([
      prisma.motorcycle.count(),
      prisma.motorcycle.count({ where: { unitStatus: 'Aktif' } }),
      prisma.motorcycle.count({ where: { unitStatus: 'Tidak_Aktif' } }),

      // Count services this month
      prisma.serviceRecord.count({
        where: {
          serviceDate: {
            gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
          },
        },
      }),

      // Monthly cost aggregation (last 6 months)
      prisma.$queryRaw<
        Array<{
          month_label: string;
          full_month: string;
          total_cost: bigint;
          motor_count: bigint;
        }>
      >`
        SELECT
          DATE_FORMAT(service_date, '%b') AS month_label,
          DATE_FORMAT(service_date, '%M %Y') AS full_month,
          COALESCE(SUM(cost), 0) AS total_cost,
          COUNT(DISTINCT motorcycle_id) AS motor_count
        FROM service_records
        WHERE service_date >= DATE_SUB(CURDATE(), INTERVAL 6 MONTH)
        GROUP BY YEAR(service_date), MONTH(service_date), month_label, full_month
        ORDER BY YEAR(service_date), MONTH(service_date)
      `,

      // Recent service records (latest 5)
      prisma.serviceRecord.findMany({
        include: {
          motorcycle: { select: { plateNumber: true, name: true } },
          serviceType: { select: { name: true } },
        },
        orderBy: [{ serviceDate: 'desc' }, { id: 'desc' }],
        take: 5,
      }),

      // Synced per-service-type schedule calculation
      computeFleetSchedules(),
    ]);

    const monthlyData = monthlyCosts.map((m) => ({
      month: m.month_label,
      fullMonth: m.full_month,
      totalCost: Number(m.total_cost),
      motorCount: Number(m.motor_count),
      avgCost:
        Number(m.motor_count) > 0
          ? Math.round(Number(m.total_cost) / Number(m.motor_count))
          : 0,
    }));

    // Attention list: all Terlambat + Segera Servis, or fallback to upcoming Aman schedules with dates
    const urgentItems = scheduleData.items.filter(
      (i) => i.scheduleStatus === 'Terlambat' || i.scheduleStatus === 'Segera Servis'
    );
    const attentionItems =
      urgentItems.length > 0
        ? urgentItems.slice(0, 10)
        : scheduleData.items.filter((i) => i.scheduleStatus === 'Aman').slice(0, 7);

    return ok({
      kpi: {
        totalMotors,
        activeMotors,
        inactiveMotors,
        overdueMotors: scheduleData.overdueMotors,
        soonMotors: scheduleData.soonMotors,
        currentMonthServices,
      },
      monthlyCosts: monthlyData,
      recentServices,
      attentionMotors: attentionItems,
    });
  } catch (err) {
    return serverError(err);
  }
}
