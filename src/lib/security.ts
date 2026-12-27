import type { APIContext } from 'astro';

// ==================== COLOR & URL SANITIZERS (ANTI-XSS / ANTI-CSS INJECTION) ====================

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

export function sanitizeHexColor(value: string | undefined | null, fallback: string): string {
  if (!value) return fallback;
  const trimmed = value.trim();
  return HEX_COLOR_RE.test(trimmed) ? trimmed.toUpperCase() : fallback;
}

export function isSafeMediaUrl(value: string | undefined | null): boolean {
  if (!value) return false;
  const trimmed = value.trim();
  if (trimmed.startsWith('/images/') || trimmed.startsWith('/api/media/')) {
    return !trimmed.includes('..') && !/[<>"'`]/.test(trimmed);
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function sanitizeMediaUrl(value: string | undefined | null, fallback: string): string {
  return isSafeMediaUrl(value) ? value!.trim() : fallback;
}

export function sanitizeExternalLink(value: string | undefined | null): string {
  if (!value) return '';
  const trimmed = value.trim();
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    // invalid URL
  }
  return '';
}

// ==================== MAGIC-BYTE IMAGE VERIFICATION ====================

export function verifyImageMagicBytes(buffer: Buffer, declaredMime: string): boolean {
  if (buffer.length < 12) return false;
  // JPEG: FF D8 FF
  if (declaredMime === 'image/jpeg') {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (declaredMime === 'image/png') {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47 &&
      buffer[4] === 0x0d &&
      buffer[5] === 0x0a &&
      buffer[6] === 0x1a &&
      buffer[7] === 0x0a
    );
  }
  // GIF: 47 49 46 38
  if (declaredMime === 'image/gif') {
    return buffer[0] === 0x47 && buffer[1] === 0x49 && buffer[2] === 0x46 && buffer[3] === 0x38;
  }
  // WebP: RIFF....WEBP
  if (declaredMime === 'image/webp') {
    return (
      buffer[0] === 0x52 &&
      buffer[1] === 0x49 &&
      buffer[2] === 0x46 &&
      buffer[3] === 0x46 &&
      buffer[8] === 0x57 &&
      buffer[9] === 0x45 &&
      buffer[10] === 0x42 &&
      buffer[11] === 0x50
    );
  }
  return false;
}

// ==================== IN-MEMORY SLIDING-WINDOW RATE LIMITER ====================

interface RateEntry {
  count: number;
  resetAt: number;
}

const rateBuckets = new Map<string, RateEntry>();
let lastPrune = Date.now();

function pruneBuckets(now: number) {
  if (now - lastPrune < 60_000) return;
  lastPrune = now;
  for (const [key, entry] of rateBuckets.entries()) {
    if (entry.resetAt <= now) rateBuckets.delete(key);
  }
}

export function getClientIp(request: Request): string {
  const xff = request.headers.get('x-forwarded-for');
  if (xff) {
    const first = xff.split(',')[0]?.trim();
    if (first) return first;
  }
  return request.headers.get('x-real-ip') || 'unknown';
}

export function checkRateLimit(params: {
  bucket: string;
  key: string;
  maxRequests: number;
  windowMs: number;
}): { allowed: boolean; retryAfterSec: number; remaining: number } {
  const now = Date.now();
  pruneBuckets(now);

  const compositeKey = `${params.bucket}:${params.key}`;
  const current = rateBuckets.get(compositeKey);

  if (!current || current.resetAt <= now) {
    rateBuckets.set(compositeKey, { count: 1, resetAt: now + params.windowMs });
    return { allowed: true, retryAfterSec: 0, remaining: params.maxRequests - 1 };
  }

  if (current.count >= params.maxRequests) {
    const retryAfterSec = Math.max(1, Math.ceil((current.resetAt - now) / 1000));
    return { allowed: false, retryAfterSec, remaining: 0 };
  }

  current.count += 1;
  return { allowed: true, retryAfterSec: 0, remaining: params.maxRequests - current.count };
}

export function rateLimitResponse(retryAfterSec: number, message?: string): Response {
  return new Response(
    JSON.stringify({
      error: message || `Demasiados intentos. Espera ${retryAfterSec} segundos e inténtalo nuevamente.`,
    }),
    {
      status: 429,
      headers: {
        'Content-Type': 'application/json',
        'Retry-After': String(retryAfterSec),
        'Cache-Control': 'no-store',
      },
    }
  );
}

// ==================== CSRF / SAME-ORIGIN VERIFICATION ====================

export function verifySameOrigin(request: Request, url: URL): boolean {
  const method = request.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
    return true;
  }

  const origin = request.headers.get('origin');
  const referer = request.headers.get('referer');
  const expectedHost = (request.headers.get('x-forwarded-host') || request.headers.get('host') || url.host).toLowerCase();

  if (origin) {
    try {
      const originHost = new URL(origin).host.toLowerCase();
      return originHost === expectedHost;
    } catch {
      return false;
    }
  }

  if (referer) {
    try {
      const refererHost = new URL(referer).host.toLowerCase();
      return refererHost === expectedHost;
    } catch {
      return false;
    }
  }

  // Reject cross-site fetch metadata when present
  const secFetchSite = request.headers.get('sec-fetch-site');
  if (secFetchSite && secFetchSite !== 'same-origin' && secFetchSite !== 'none') {
    return false;
  }

  return true;
}

// ==================== SECURITY RESPONSE HEADERS ====================

export function applySecurityHeaders(response: Response, context: Pick<APIContext, 'url'>): Response {
  const headers = new Headers(response.headers);
  const path = context.url.pathname;

  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('X-Frame-Options', 'DENY');
  headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()');
  headers.set('Cross-Origin-Opener-Policy', 'same-origin');
  headers.set('Strict-Transport-Security', 'max-age=63072000; includeSubDomains; preload');

  // Strict CSP (compatible with Astro SSR, React hydration, Google Fonts, Cloudinary/HTTPS images, and WhatsApp)
  if (path.startsWith('/api/media/')) {
    headers.set('Content-Security-Policy', "default-src 'none'; sandbox");
  } else {
    headers.set(
      'Content-Security-Policy',
      [
        "default-src 'self'",
        "script-src 'self' 'unsafe-inline'",
        "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
        "font-src 'self' https://fonts.gstatic.com data:",
        "img-src 'self' data: blob: https:",
        "connect-src 'self' https://api.cloudinary.com",
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self'",
        "frame-ancestors 'none'",
        'upgrade-insecure-requests',
      ].join('; ')
    );
  }

  // Prevent browser/proxy caching of admin panels and sensitive API endpoints
  if (path.startsWith('/admin') || (path.startsWith('/api/') && !path.startsWith('/api/media/'))) {
    headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    headers.set('Pragma', 'no-cache');
  }

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}
