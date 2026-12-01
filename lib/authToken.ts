export type UserRole = 'Super Admin' | 'Admin Operasional' | 'Mekanik';

export interface SessionPayload {
  userId: number;
  name: string;
  email: string;
  role: UserRole;
  lastActivity: number;
  exp: number;
}

export const SESSION_COOKIE_NAME = 'garasi44_session';
const SESSION_DURATION_SECONDS = 60 * 60 * 24 * 7; // 7 days max absolute lifetime

// Idle timeout per role (seconds)
export const ROLE_IDLE_TIMEOUT_SECONDS: Record<UserRole, number> = {
  'Super Admin': 30 * 60, // 30 menit
  'Admin Operasional': 60 * 60, // 60 menit
  Mekanik: 120 * 60, // 120 menit
};

export function getIdleTimeoutSeconds(role: UserRole): number {
  return ROLE_IDLE_TIMEOUT_SECONDS[role] ?? 30 * 60;
}

function getAuthSecret(): string {
  return process.env.AUTH_SECRET || 'garasi44-service44-internal-auth-secret-2026';
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(str: string): Uint8Array {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function signHmac(message: string): Promise<string> {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(getAuthSecret()),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(message));
  return toBase64Url(new Uint8Array(signature));
}

export async function createSessionToken(
  user: Omit<SessionPayload, 'exp' | 'lastActivity'>
): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const payload: SessionPayload = {
    ...user,
    lastActivity: now,
    exp: now + SESSION_DURATION_SECONDS,
  };
  const encodedPayload = toBase64Url(new TextEncoder().encode(JSON.stringify(payload)));
  const signature = await signHmac(encodedPayload);
  return `${encodedPayload}.${signature}`;
}

export async function verifySessionToken(token: string | undefined): Promise<SessionPayload | null> {
  if (!token || !token.includes('.')) return null;
  const [encodedPayload, signature] = token.split('.');
  if (!encodedPayload || !signature) return null;

  try {
    const expectedSig = await signHmac(encodedPayload);
    if (signature.length !== expectedSig.length) return null;
    let diff = 0;
    for (let i = 0; i < signature.length; i++) {
      diff |= signature.charCodeAt(i) ^ expectedSig.charCodeAt(i);
    }
    if (diff !== 0) return null;

    const jsonStr = new TextDecoder().decode(fromBase64Url(encodedPayload));
    const parsed = JSON.parse(jsonStr) as SessionPayload;
    const now = Math.floor(Date.now() / 1000);
    if (!parsed.exp || parsed.exp < now) {
      return null;
    }
    if (
      parsed.role !== 'Super Admin' &&
      parsed.role !== 'Admin Operasional' &&
      parsed.role !== 'Mekanik'
    ) {
      return null;
    }
    const idleLimit = getIdleTimeoutSeconds(parsed.role);
    if (!parsed.lastActivity || now - parsed.lastActivity > idleLimit) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function canAccessPath(role: UserRole, pathname: string): boolean {
  if (role === 'Super Admin') return true;

  if (role === 'Admin Operasional') {
    if (pathname.startsWith('/pengguna') || pathname.startsWith('/pengaturan')) {
      return false;
    }
    return true;
  }

  // Mekanik (only view)
  if (
    pathname.startsWith('/input-servis') ||
    pathname.startsWith('/pengguna') ||
    pathname.startsWith('/pengaturan')
  ) {
    return false;
  }
  return true;
}
