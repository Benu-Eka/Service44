import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/serverAuth';

// POST /api/reset — Super Admin only
export async function POST(req: NextRequest) {
  const auth = await requireRole(req, ['Super Admin']);
  if (auth.response) return auth.response;

  try {
    const body = await req.json().catch(() => ({}));
    const mode = (body as { mode?: string }).mode || 'partial'; // 'partial' | 'full'

    if (mode === 'full') {
      // Hapus SEMUA data termasuk users, service_types, app_settings
      await prisma.$transaction([
        prisma.serviceRecord.deleteMany(),
        prisma.motorcycle.deleteMany(),
        prisma.serviceType.deleteMany(),
        prisma.user.deleteMany(),
        prisma.appSettings.deleteMany(),
      ]);

      return NextResponse.json({
        success: true,
        message: 'Semua data berhasil dihapus (motor, servis, tipe servis, pengguna, pengaturan).',
      });
    }

    // Default: partial — hanya hapus service_records dan motorcycles
    await prisma.$transaction([
      prisma.serviceRecord.deleteMany(),
      prisma.motorcycle.deleteMany(),
    ]);

    return NextResponse.json({
      success: true,
      message: 'Data motor dan riwayat servis berhasil dihapus. Tipe servis, pengguna, dan pengaturan tetap tersimpan.',
    });
  } catch (error) {
    console.error('Reset error:', error);
    return NextResponse.json(
      { success: false, message: 'Gagal menghapus data: ' + (error as Error).message },
      { status: 500 },
    );
  }
}
