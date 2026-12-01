import { NextResponse } from 'next/server';

export function ok<T>(data: T, status = 200) {
  return NextResponse.json({ success: true, data }, { status });
}

export function fail(message: string, status = 400) {
  return NextResponse.json({ success: false, error: message }, { status });
}

export function serverError(err: unknown) {
  const message = err instanceof Error ? err.message : 'Internal server error';
  console.error('[GARASI44 API Error]', err);
  return NextResponse.json({ success: false, error: message }, { status: 500 });
}
