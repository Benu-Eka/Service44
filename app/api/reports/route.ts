import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { ok, serverError } from '@/lib/apiResponse';
import { requireRole } from '@/lib/serverAuth';

// GET /api/reports — Monthly & category service cost breakdown for Laporan page
export async function GET(request: NextRequest) {
  const auth = await requireRole(request, ['Super Admin', 'Admin Operasional', 'Mekanik']);
  if (auth.response) return auth.response;

  try {
    const [monthlyRows, records] = await Promise.all([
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
          COUNT(*) AS motor_count
        FROM service_records
        WHERE service_date >= DATE_SUB(CURDATE(), INTERVAL 6 MONTH)
        GROUP BY YEAR(service_date), MONTH(service_date), month_label, full_month
        ORDER BY YEAR(service_date), MONTH(service_date)
      `,
      prisma.serviceRecord.findMany({
        select: {
          cost: true,
          serviceType: { select: { name: true } },
        },
      }),
    ]);

    const monthlyCosts = monthlyRows.map((m) => ({
      month: m.month_label,
      fullMonth: m.full_month,
      totalCost: Number(m.total_cost),
      motorCount: Number(m.motor_count),
      avgCost:
        Number(m.motor_count) > 0
          ? Math.round(Number(m.total_cost) / Number(m.motor_count))
          : 0,
    }));

    const categoryMap = new Map<string, { count: number; total: number }>();
    for (const rec of records) {
      const category = rec.serviceType?.name || 'Lainnya';
      const current = categoryMap.get(category) ?? { count: 0, total: 0 };
      current.count += 1;
      current.total += rec.cost;
      categoryMap.set(category, current);
    }

    const categorySummary = Array.from(categoryMap.entries())
      .map(([category, val]) => ({ category, ...val }))
      .sort((a, b) => b.total - a.total);

    return ok({
      monthlyCosts,
      categorySummary,
    });
  } catch (err) {
    return serverError(err);
  }
}
