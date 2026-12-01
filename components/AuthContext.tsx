'use client';

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { getIdleTimeoutSeconds, type UserRole } from '@/lib/authToken';

export interface CurrentAuthUser {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  status: 'Aktif' | 'Nonaktif';
  idleTimeoutSeconds?: number;
}

interface AuthContextValue {
  user: CurrentAuthUser | null;
  loading: boolean;
  isSuperAdmin: boolean;
  isAdminOperasional: boolean;
  isMekanik: boolean;
  canEditOperational: boolean;
  refreshUser: () => Promise<void>;
  logout: (reason?: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<CurrentAuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const pathname = usePathname();

  const lastActivityRef = useRef<number>(0);
  const lastTouchRef = useRef<number>(0);

  const refreshUser = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/me', { cache: 'no-store' });
      if (res.ok) {
        const json = await res.json();
        if (json.success && json.data) {
          setUser(json.data);
          return;
        }
      }
      setUser(null);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    async function loadUser() {
      try {
        const res = await fetch('/api/auth/me', { cache: 'no-store' });
        if (res.ok && active) {
          const json = await res.json();
          if (json.success && json.data && active) {
            setUser(json.data);
            lastActivityRef.current = Date.now();
            lastTouchRef.current = Date.now();
            return;
          }
        }
        if (active) setUser(null);
      } catch {
        if (active) setUser(null);
      } finally {
        if (active) setLoading(false);
      }
    }
    loadUser();
    return () => {
      active = false;
    };
  }, [pathname]);

  const logout = useCallback(
    async (reason?: string) => {
      try {
        await fetch('/api/auth/logout', { method: 'POST' });
      } finally {
        setUser(null);
        router.push(reason ? `/login?reason=${encodeURIComponent(reason)}` : '/login');
        router.refresh();
      }
    },
    [router]
  );

  // Track user activity & enforce role-based idle timeout
  useEffect(() => {
    if (!user || pathname === '/login') return;

    const timeoutMs =
      (user.idleTimeoutSeconds ?? getIdleTimeoutSeconds(user.role)) * 1000;
    const now = Date.now();
    if (!lastActivityRef.current) lastActivityRef.current = now;
    if (!lastTouchRef.current) lastTouchRef.current = now;

    const handleActivity = () => {
      const ts = Date.now();
      lastActivityRef.current = ts;
      // Refresh server sliding cookie at most once every 2 minutes while active
      if (ts - lastTouchRef.current >= 120_000) {
        lastTouchRef.current = ts;
        fetch('/api/auth/me?touch=1', { cache: 'no-store' }).catch(() => {});
      }
    };

    const events: Array<keyof WindowEventMap> = [
      'mousemove',
      'mousedown',
      'keydown',
      'scroll',
      'touchstart',
    ];
    for (const ev of events) {
      window.addEventListener(ev, handleActivity, { passive: true });
    }

    const intervalId = window.setInterval(() => {
      const idleDuration = Date.now() - lastActivityRef.current;
      if (idleDuration >= timeoutMs) {
        logout('timeout');
      }
    }, 15_000);

    return () => {
      for (const ev of events) {
        window.removeEventListener(ev, handleActivity);
      }
      window.clearInterval(intervalId);
    };
  }, [user, pathname, logout]);

  const role = user?.role;
  const isSuperAdmin = role === 'Super Admin';
  const isAdminOperasional = role === 'Admin Operasional';
  const isMekanik = role === 'Mekanik';
  const canEditOperational = isSuperAdmin || isAdminOperasional;

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isSuperAdmin,
        isAdminOperasional,
        isMekanik,
        canEditOperational,
        refreshUser,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
