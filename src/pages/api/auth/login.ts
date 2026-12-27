import type { APIRoute } from 'astro';
import { eq } from 'drizzle-orm';
import { getDb, isDatabaseConfigured } from '../../../db';
import { users } from '../../../db/schema';
import { createAdminSession, verifyPassword, logAudit } from '../../../lib/auth';
import { checkRateLimit, getClientIp, rateLimitResponse } from '../../../lib/security';
import { loginSchema } from '../../../lib/validations';

export const POST: APIRoute = async ({ request, cookies }) => {
  if (!isDatabaseConfigured()) {
    return new Response(JSON.stringify({ error: 'Base de datos TiDB no configurada.' }), {
      status: 503,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const clientIp = getClientIp(request);

  // Global IP rate limit: max 12 login requests per 15 minutes
  const ipLimit = checkRateLimit({
    bucket: 'login_ip',
    key: clientIp,
    maxRequests: 12,
    windowMs: 15 * 60 * 1000,
  });
  if (!ipLimit.allowed) {
    return rateLimitResponse(
      ipLimit.retryAfterSec,
      `Demasiados intentos de acceso. Por seguridad, espera ${Math.ceil(ipLimit.retryAfterSec / 60)} minuto(s).`
    );
  }

  try {
    const body = await request.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return new Response(
        JSON.stringify({ error: parsed.error.issues[0]?.message || 'Datos inválidos' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const email = parsed.data.email.trim().toLowerCase();

    // Per-account brute-force protection: max 6 attempts per 15 min
    const acctLimit = checkRateLimit({
      bucket: 'login_acct',
      key: `${clientIp}:${email}`,
      maxRequests: 6,
      windowMs: 15 * 60 * 1000,
    });
    if (!acctLimit.allowed) {
      await logAudit({
        user: null,
        action: 'LOGIN_RATE_LIMITED',
        entityType: 'auth',
        entityId: email,
        details: { ip: clientIp },
      });
      return rateLimitResponse(
        acctLimit.retryAfterSec,
        `Cuenta temporalmente protegida por múltiples intentos fallidos. Intenta en ${Math.ceil(acctLimit.retryAfterSec / 60)} min.`
      );
    }

    const db = getDb();
    const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);

    if (!user || !user.isActive || !verifyPassword(parsed.data.password, user.passwordHash)) {
      await logAudit({
        user: null,
        action: 'LOGIN_FAILED',
        entityType: 'auth',
        entityId: email,
        details: { ip: clientIp },
      });
      return new Response(JSON.stringify({ error: 'Correo o contraseña incorrectos.' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    await createAdminSession(user.id, cookies);
    await logAudit({
      user: { id: user.id, name: user.name, email: user.email, roleName: 'Admin', permissions: ['all'] },
      action: 'LOGIN',
      entityType: 'auth',
      entityId: user.id,
      details: { email: user.email, ip: clientIp },
    });

    return new Response(
      JSON.stringify({
        ok: true,
        user: { id: user.id, name: user.name, email: user.email },
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    console.error('[api/auth/login]', err);
    return new Response(JSON.stringify({ error: 'Error al iniciar sesión.' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};
