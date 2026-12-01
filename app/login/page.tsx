'use client';

import React, { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Eye, EyeOff, Lock, LogIn, Mail, ShieldCheck } from 'lucide-react';

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get('next') || '/';
  const reason = searchParams.get('reason');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const json = await res.json();

      if (res.ok && json.success) {
        router.push(nextPath);
        router.refresh();
      } else {
        setError(json.error || 'Email atau password tidak sesuai.');
      }
    } catch {
      setError('Gagal terhubung ke server. Pastikan koneksi dan database aktif.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F5F5F5] px-4 py-10">
      <div className="fixed inset-x-0 top-0 h-1.5 bg-gradient-to-r from-[#C00303] to-[#171717]" />

      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <div className="g44-btn-gradient mx-auto flex h-14 w-14 items-center justify-center rounded-2xl text-lg font-bold tracking-tight text-[#FDFDFD] shadow-md">
            G44
          </div>
          <h1 className="mt-4 text-2xl font-bold tracking-tight text-[#171717]">GARASI44</h1>
          <p className="mt-1 text-sm text-neutral-500">
            Fleet &amp; Service Management · Sistem Service44
          </p>
        </div>

        <div className="rounded-2xl border border-neutral-200 bg-[#FDFDFD] p-6 shadow-sm sm:p-8">
          <div className="mb-5">
            <h2 className="text-lg font-bold text-[#171717]">Masuk ke Sistem</h2>
            <p className="mt-0.5 text-xs text-neutral-500">
              Gunakan email dan password akun yang terdaftar.
            </p>
          </div>

          {reason === 'timeout' && !error && (
            <div
              role="status"
              className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-800"
            >
              Sesi login Anda berakhir karena tidak ada aktivitas. Silakan masuk kembali.
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-[#C00303]"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#171717]">Email</label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@garasi44.id"
                  className="h-10 w-full rounded-lg border border-neutral-200 bg-[#F5F5F5] pl-9 pr-3 text-xs text-[#171717] placeholder:text-neutral-400 focus:border-[#C00303] focus:bg-[#FDFDFD] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#171717]">Password</label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan password"
                  className="h-10 w-full rounded-lg border border-neutral-200 bg-[#F5F5F5] pl-9 pr-10 text-xs text-[#171717] placeholder:text-neutral-400 focus:border-[#C00303] focus:bg-[#FDFDFD] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-neutral-400 hover:text-[#171717]"
                  aria-label={showPassword ? 'Sembunyikan password' : 'Lihat password'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="g44-btn-gradient inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg px-4 text-xs font-semibold text-[#FDFDFD] shadow-sm transition-all disabled:cursor-not-allowed disabled:opacity-60"
            >
              <LogIn className="h-4 w-4" />
              {submitting ? 'Memproses...' : 'Masuk'}
            </button>
          </form>

          <div className="mt-5 rounded-lg border border-neutral-200 bg-[#F5F5F5] p-3 text-[11px] text-neutral-600">
            <div className="flex items-center gap-1.5 font-semibold text-[#171717]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#C00303]" />
              <span>Hak Akses Berbasis Role</span>
            </div>
            <p className="mt-1 leading-relaxed">
              Mendukung 3 level akses: <strong>Super Admin</strong>,{' '}
              <strong>Admin Operasional</strong>, dan <strong>Mekanik (Only View)</strong>.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <React.Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#F5F5F5] text-xs text-neutral-500">
          Memuat halaman login...
        </div>
      }
    >
      <LoginForm />
    </React.Suspense>
  );
}
