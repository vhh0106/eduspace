import { NextResponse } from 'next/server';
import { ZodError } from 'zod';

export function ok<T>(data: T, meta?: Record<string, unknown>, status = 200) {
  return NextResponse.json(
    meta ? { success: true, data, meta } : { success: true, data },
    { status }
  );
}

export function fail(code: string, message: string, status = 400, details?: unknown) {
  return NextResponse.json(
    {
      success: false,
      error: {
        code,
        message,
        ...(details !== undefined ? { details } : {}),
      },
    },
    { status }
  );
}

export function handleApiError(err: unknown) {
  if (err instanceof ZodError) {
    return fail(
      'VALIDATION_ERROR',
      err.errors[0]?.message || 'Dữ liệu đầu vào không hợp lệ.',
      400,
      err.errors.map((e) => ({ path: e.path.join('.'), message: e.message }))
    );
  }
  console.error('[EduSpace API Error]', err);
  return fail('INTERNAL_ERROR', 'Đã xảy ra sự cố trên máy chủ. Vui lòng thử lại sau.', 500);
}

// Simple in-memory rate limiter for Phase 1 Modular Monolith (replaceable with Redis)
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

export function checkRateLimit(key: string, maxRequests = 20, windowMs = 60_000): boolean {
  const now = Date.now();
  const bucket = rateBuckets.get(key);
  if (!bucket || bucket.resetAt < now) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (bucket.count >= maxRequests) {
    return false;
  }
  bucket.count += 1;
  return true;
}
