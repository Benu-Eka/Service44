import React from 'react';
import type { LucideIcon } from 'lucide-react';

export type StatTone = 'navy' | 'green' | 'slate' | 'blue' | 'yellow' | 'red';

const TONE_STYLES: Record<
  StatTone,
  {
    iconBg: string;
    iconText: string;
    accentBar: string;
    captionText: string;
  }
> = {
  navy: {
    iconBg: 'bg-gradient-to-br from-[#C00303] to-[#171717]',
    iconText: 'text-[#FDFDFD]',
    accentBar: 'bg-gradient-to-r from-[#C00303] to-[#171717]',
    captionText: 'text-neutral-600',
  },
  green: {
    iconBg: 'bg-emerald-50',
    iconText: 'text-emerald-700',
    accentBar: 'bg-emerald-600',
    captionText: 'text-emerald-700',
  },
  slate: {
    iconBg: 'bg-[#F5F5F5]',
    iconText: 'text-[#171717]',
    accentBar: 'bg-neutral-400',
    captionText: 'text-neutral-600',
  },
  blue: {
    iconBg: 'bg-red-50',
    iconText: 'text-[#C00303]',
    accentBar: 'bg-[#C00303]',
    captionText: 'text-[#C00303]',
  },
  yellow: {
    iconBg: 'bg-amber-50',
    iconText: 'text-amber-700',
    accentBar: 'bg-amber-500',
    captionText: 'text-amber-700',
  },
  red: {
    iconBg: 'bg-red-50',
    iconText: 'text-[#C00303]',
    accentBar: 'bg-[#C00303]',
    captionText: 'text-[#C00303]',
  },
};

interface StatCardProps {
  title: string;
  value: string;
  caption: string;
  icon: LucideIcon;
  tone?: StatTone;
}

export function StatCard({ title, value, caption, icon: Icon, tone = 'blue' }: StatCardProps) {
  const styles = TONE_STYLES[tone];

  return (
    <div className="relative overflow-hidden rounded-xl border border-neutral-200 bg-[#FDFDFD] p-5 shadow-sm transition-shadow hover:shadow-md">
      <div className={`absolute inset-x-0 top-0 h-1 ${styles.accentBar}`} />
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wide text-neutral-500">{title}</p>
          <p className="mt-2 text-2xl font-bold tracking-tight text-[#171717]">{value}</p>
        </div>
        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${styles.iconBg} ${styles.iconText}`}
        >
          <Icon className="h-5 w-5" />
        </div>
      </div>
      <p className={`mt-3 text-xs font-medium ${styles.captionText}`}>{caption}</p>
    </div>
  );
}
