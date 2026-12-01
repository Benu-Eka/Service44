import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { AppShell } from '@/components/AppShell';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'GARASI44 — Fleet & Service Management',
  description: 'Dashboard administrasi pengelolaan armada motor dan operasional servis GARASI44.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={`${inter.variable} h-full antialiased`}>
      <body className="min-h-full bg-[#F5F5F5] font-sans text-[#171717]">
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
