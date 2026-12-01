import { NextRequest } from 'next/server';
import { ok, serverError } from '@/lib/apiResponse';
import { requireRole } from '@/lib/serverAuth';
import { computeFleetSchedules } from '@/lib/scheduleService';

// GET /api/schedules — Detailed schedule per motorcycle x active service type
export async function GET(request: NextRequest) {
  const auth = await requireRole(request, ['Super Admin', 'Admin Operasional', 'Mekanik']);
  if (auth.response) return auth.response;

  try {
    const result = await computeFleetSchedules();
    return ok({
      items: result.items,
      totalMotors: result.totalActiveMotors,
      leadDays: result.leadDays,
    });
  } catch (err) {
    return serverError(err);
  }
}
