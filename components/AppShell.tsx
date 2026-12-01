'use client';

import React, { useState } from 'react';
import { usePathname } from 'next/navigation';
import { Sidebar } from '@/components/Sidebar';
import { Header } from '@/components/Header';
import { ServiceMasterProvider } from '@/components/ServiceMasterContext';
import { AuthProvider } from '@/components/AuthContext';

interface AppShellProps {
  children: React.ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  const pathname = usePathname();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  if (pathname === '/login') {
    return <AuthProvider>{children}</AuthProvider>;
  }

  return (
    <AuthProvider>
      <ServiceMasterProvider>
        <div className="flex min-h-screen bg-[#F5F5F5] text-[#171717]">
          <Sidebar
            collapsed={sidebarCollapsed}
            onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
            mobileOpen={mobileMenuOpen}
            onCloseMobile={() => setMobileMenuOpen(false)}
          />

          <div className="flex min-w-0 flex-1 flex-col">
            <Header onOpenMobileMenu={() => setMobileMenuOpen(true)} />
            <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
              <div className="mx-auto w-full max-w-7xl">{children}</div>
            </main>
            <footer className="border-t border-neutral-200 bg-[#FDFDFD] px-4 py-3 text-center text-xs text-neutral-500 sm:px-6 lg:text-left">
              <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-1 sm:flex-row">
                <span>
                  <strong className="font-semibold text-[#171717]">GARASI44</strong> · Fleet &amp; Service Management
                </span>
                <span>Sistem Manajemen Armada · Identitas Resmi G44</span>
              </div>
            </footer>
          </div>
        </div>
      </ServiceMasterProvider>
    </AuthProvider>
  );
}
