import React from 'react';

export type BadgeTone = 'green' | 'yellow' | 'red' | 'blue' | 'slate';

const TONE_CLASSES: Record<BadgeTone, string> = {
  green: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  yellow: 'bg-amber-50 text-amber-700 ring-amber-600/20',
  red: 'bg-rose-50 text-rose-700 ring-rose-600/20',
  blue: 'bg-blue-50 text-blue-700 ring-blue-600/20',
  slate: 'bg-slate-100 text-slate-700 ring-slate-500/20',
};

const DOT_CLASSES: Record<BadgeTone, string> = {
  green: 'bg-emerald-500',
  yellow: 'bg-amber-500',
  red: 'bg-rose-500',
  blue: 'bg-blue-500',
  slate: 'bg-slate-400',
};

export function getStatusTone(status: string): BadgeTone {
  switch (status) {
    case 'Aman':
    case 'Aktif':
    case 'Selesai':
      return 'green';
    case 'Segera Servis':
    case 'Proses':
    case 'Menunggu Sparepart':
      return 'yellow';
    case 'Terlambat':
    case 'Nonaktif':
      return 'red';
    case 'Tidak Aktif':
    case 'Belum Ada Riwayat':
      return 'slate';
    default:
      return 'blue';
  }
}

interface StatusBadgeProps {
  label: string;
  tone?: BadgeTone;
  withDot?: boolean;
}

export function StatusBadge({ label, tone, withDot = true }: StatusBadgeProps) {
  const resolvedTone = tone ?? getStatusTone(label);
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${TONE_CLASSES[resolvedTone]}`}
    >
      {withDot && <span className={`h-1.5 w-1.5 rounded-full ${DOT_CLASSES[resolvedTone]}`} />}
      {label}
    </span>
  );
}
