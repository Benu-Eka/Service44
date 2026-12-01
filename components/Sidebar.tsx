'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChevronLeft, ChevronRight, ShieldCheck, X } from 'lucide-react';
import { NAV_ITEMS, type NavItem } from '@/lib/navigation';
import { useAuth } from '@/components/AuthContext';
import { canAccessPath } from '@/lib/authToken';

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const pathname = usePathname();
  const { user } = useAuth();
  const role = user?.role ?? 'Mekanik';

  const mainItems = NAV_ITEMS.filter(
    (item) => item.section === 'main' && canAccessPath(role, item.href)
  );
  const bottomItems = NAV_ITEMS.filter(
    (item) => item.section === 'bottom' && canAccessPath(role, item.href)
  );

  const renderNavLink = (item: NavItem, isMobile = false) => {
    const Icon = item.icon;
    const isActive =
      item.href === '/' ? pathname === '/' : pathname === item.href || pathname.startsWith(`${item.href}/`);
    const compact = collapsed && !isMobile;

    return (
      <Link
        key={item.href}
        href={item.href}
        onClick={() => {
          if (isMobile) onCloseMobile();
        }}
        title={compact ? item.label : undefined}
        className={`group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all ${
          isActive
            ? 'bg-[#FDFDFD] text-[#C00303] font-semibold shadow-sm'
            : 'text-[#FDFDFD]/85 hover:bg-white/10 hover:text-[#FDFDFD]'
        } ${compact ? 'justify-center px-2' : ''}`}
      >
        <Icon
          className={`h-5 w-5 shrink-0 transition-colors ${
            isActive ? 'text-[#C00303]' : 'text-[#FDFDFD]/75 group-hover:text-[#FDFDFD]'
          }`}
        />
        {!compact && <span className="truncate">{item.label}</span>}
      </Link>
    );
  };

  const renderBrand = (isMobile = false) => {
    const compact = collapsed && !isMobile;
    return (
      <div className="flex items-center justify-between border-b border-white/15 px-4 py-4">
        <Link
          href="/"
          onClick={() => {
            if (isMobile) onCloseMobile();
          }}
          className={`flex items-center gap-3 overflow-hidden ${compact ? 'mx-auto' : ''}`}
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FDFDFD] font-bold tracking-tight text-[#C00303] shadow-sm">
            G44
          </div>
          {!compact && (
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-base font-bold tracking-wide text-[#FDFDFD]">GARASI44</span>
              </div>
              <p className="truncate text-[11px] font-medium text-[#FDFDFD]/75">
                Fleet &amp; Service Management
              </p>
            </div>
          )}
        </Link>

        {isMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded-lg p-1.5 text-[#FDFDFD]/80 hover:bg-white/10 hover:text-[#FDFDFD]"
            aria-label="Tutup menu"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>
    );
  };

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={`g44-sidebar-gradient sticky top-0 hidden h-screen shrink-0 flex-col text-[#FDFDFD] transition-all duration-200 lg:flex ${
          collapsed ? 'w-20' : 'w-64'
        }`}
      >
        {renderBrand(false)}

        <div className="flex flex-1 flex-col justify-between overflow-y-auto px-3 py-4">
          <div className="space-y-1">
            {!collapsed && (
              <p className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#FDFDFD]/60">
                Operasional
              </p>
            )}
            <nav className="space-y-1" aria-label="Menu Utama">
              {mainItems.map((item) => renderNavLink(item, false))}
            </nav>
          </div>

          <div className="space-y-2 border-t border-white/15 pt-4">
            {bottomItems.length > 0 && (
              <>
                {!collapsed && (
                  <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-[#FDFDFD]/60">
                    Sistem
                  </p>
                )}
                <nav className="space-y-1" aria-label="Menu Sistem">
                  {bottomItems.map((item) => renderNavLink(item, false))}
                </nav>
              </>
            )}

            {!collapsed && (
              <div className="mt-3 rounded-lg border border-white/15 bg-black/25 px-3 py-2.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#FDFDFD]">
                  <ShieldCheck className="h-4 w-4 text-[#FDFDFD]" />
                  <span>Sistem Siap Operasional</span>
                </div>
                <p className="mt-1 text-[11px] leading-relaxed text-[#FDFDFD]/70">
                  Identitas Resmi G44 · Service44
                </p>
              </div>
            )}

            <button
              type="button"
              onClick={onToggleCollapse}
              className={`mt-2 flex w-full items-center gap-2 rounded-lg border border-white/15 bg-black/20 px-3 py-2 text-xs font-medium text-[#FDFDFD]/90 transition-colors hover:bg-white/10 hover:text-[#FDFDFD] ${
                collapsed ? 'justify-center px-2' : 'justify-between'
              }`}
              aria-label={collapsed ? 'Perbesar sidebar' : 'Perkecil sidebar'}
            >
              {!collapsed && <span>Perkecil Sidebar</span>}
              {collapsed ? (
                <ChevronRight className="h-4 w-4" />
              ) : (
                <ChevronLeft className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-neutral-950/50 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="g44-sidebar-gradient relative z-10 flex h-full w-72 max-w-[85vw] flex-col text-[#FDFDFD] shadow-2xl">
            {renderBrand(true)}
            <div className="flex flex-1 flex-col justify-between overflow-y-auto px-3 py-4">
              <div className="space-y-1">
                <p className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#FDFDFD]/60">
                  Operasional
                </p>
                <nav className="space-y-1" aria-label="Menu Mobile Utama">
                  {mainItems.map((item) => renderNavLink(item, true))}
                </nav>
              </div>
              {bottomItems.length > 0 && (
                <div className="space-y-2 border-t border-white/15 pt-4">
                  <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-[#FDFDFD]/60">
                    Sistem
                  </p>
                  <nav className="space-y-1" aria-label="Menu Mobile Sistem">
                    {bottomItems.map((item) => renderNavLink(item, true))}
                  </nav>
                </div>
              )}
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
