import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { ok, serverError } from '@/lib/apiResponse';
import { requireRole } from '@/lib/serverAuth';

// GET /api/settings
export async function GET(request: NextRequest) {
  const auth = await requireRole(request, ['Super Admin', 'Admin Operasional', 'Mekanik']);
  if (auth.response) return auth.response;

  try {
    let settings = await prisma.appSettings.findFirst();
    if (!settings) {
      settings = await prisma.appSettings.create({ data: {} });
    }
    return ok(settings);
  } catch (err) {
    return serverError(err);
  }
}

// PATCH /api/settings — Super Admin only
export async function PATCH(request: NextRequest) {
  const auth = await requireRole(request, ['Super Admin']);
  if (auth.response) return auth.response;

  try {
    const body = await request.json();
    let settings = await prisma.appSettings.findFirst();
    if (!settings) {
      settings = await prisma.appSettings.create({ data: {} });
    }

    const updateData: Record<string, unknown> = {};
    if (body.appName !== undefined) updateData.appName = body.appName;
    if (body.orgName !== undefined) updateData.orgName = body.orgName;
    if (body.defaultIntervalKm !== undefined) updateData.defaultIntervalKm = Number(body.defaultIntervalKm);
    if (body.defaultIntervalDays !== undefined) updateData.defaultIntervalDays = Number(body.defaultIntervalDays);
    if (body.reminderLeadDays !== undefined) updateData.reminderLeadDays = Number(body.reminderLeadDays);
    if (body.alertsEnabled !== undefined) updateData.alertsEnabled = Boolean(body.alertsEnabled);

    const updated = await prisma.appSettings.update({
      where: { id: settings.id },
      data: updateData,
    });

    return ok(updated);
  } catch (err) {
    return serverError(err);
  }
}
