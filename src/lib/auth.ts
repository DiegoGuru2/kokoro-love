import crypto from 'node:crypto';
import type { AstroCookies } from 'astro';
import { eq, and, gt, lt } from 'drizzle-orm';
import { getDb, isDatabaseConfigured } from '../db';
import { sessions, users, roles, auditLogs } from '../db/schema';

export const SESSION_COOKIE_NAME = 'kokoro_admin_session';
const SESSION_TTL_DAYS = 7;

export type AdminPermission =
  | 'all'
  | 'orders'
  | 'inventory'
  | 'customers'
  | 'products'
  | 'categories'
  | 'media'
  | 'promotions'
  | 'settings'
  | 'users'
  | 'audit';

function readSecret(): string {
  const fromProc = typeof process !== 'undefined' ? process.env?.SESSION_SECRET : undefined;
  let fromMeta: string | undefined;
  try {
    fromMeta = (import.meta as unknown as { env?: Record<string, string | undefined> }).env?.SESSION_SECRET;
  } catch {
    // ignore
  }
  const secret = fromProc || fromMeta;
  if (!secret || secret.length < 16) {
    if (process.env.VERCEL || process.env.NODE_ENV === 'production') {
      console.warn('[auth] WARNING: SESSION_SECRET env var should be configured with 32+ random chars.');
    }
    return 'kokoro-love-dev-fallback-secret-change-me-2026';
  }
  return secret;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

function hashToken(rawToken: string): string {
  return crypto.createHmac('sha256', readSecret()).update(rawToken).digest('hex');
}

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  roleName: string;
  permissions: string[];
}

export async function createAdminSession(userId: number, cookies: AstroCookies): Promise<string> {
  const db = getDb();
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashToken(rawToken);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + SESSION_TTL_DAYS * 24 * 60 * 60 * 1000);

  // Prune expired sessions opportunistically
  await db.delete(sessions).where(lt(sessions.expiresAt, now)).catch(() => {});

  await db.insert(sessions).values({
    tokenHash,
    userId,
    expiresAt,
  });

  await db
    .update(users)
    .set({ lastLoginAt: now })
    .where(eq(users.id, userId));

  const isProd = process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL);
  cookies.set(SESSION_COOKIE_NAME, rawToken, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd,
    path: '/',
    expires: expiresAt,
  });

  return rawToken;
}

export async function revokeUserSessions(userId: number): Promise<void> {
  if (!isDatabaseConfigured()) return;
  try {
    const db = getDb();
    await db.delete(sessions).where(eq(sessions.userId, userId));
  } catch (err) {
    console.error('[auth] Failed to revoke sessions:', err);
  }
}

export async function destroyAdminSession(cookies: AstroCookies): Promise<void> {
  const rawToken = cookies.get(SESSION_COOKIE_NAME)?.value;
  if (rawToken && isDatabaseConfigured()) {
    try {
      const db = getDb();
      const tokenHash = hashToken(rawToken);
      await db.delete(sessions).where(eq(sessions.tokenHash, tokenHash));
    } catch {
      // ignore cleanup failures
    }
  }
  cookies.delete(SESSION_COOKIE_NAME, { path: '/' });
}

export async function getSessionUser(cookies: AstroCookies): Promise<AuthUser | null> {
  if (!isDatabaseConfigured()) return null;
  const rawToken = cookies.get(SESSION_COOKIE_NAME)?.value;
  if (!rawToken || rawToken.length < 32) return null;

  try {
    const db = getDb();
    const tokenHash = hashToken(rawToken);
    const now = new Date();

    const rows = await db
      .select({
        userId: users.id,
        name: users.name,
        email: users.email,
        isActive: users.isActive,
        roleName: roles.name,
        permissionsJson: roles.permissionsJson,
      })
      .from(sessions)
      .innerJoin(users, eq(sessions.userId, users.id))
      .leftJoin(roles, eq(users.roleId, roles.id))
      .where(and(eq(sessions.tokenHash, tokenHash), gt(sessions.expiresAt, now)))
      .limit(1);

    const match = rows[0];
    if (!match || !match.isActive) return null;

    let permissions: string[] = [];
    if (match.permissionsJson) {
      try {
        const parsed = JSON.parse(match.permissionsJson);
        if (Array.isArray(parsed)) permissions = parsed.map(String);
      } catch {
        permissions = [];
      }
    }

    return {
      id: match.userId,
      name: match.name,
      email: match.email,
      roleName: match.roleName || 'Administrador',
      permissions,
    };
  } catch (err) {
    console.error('[auth] Session lookup failed:', err);
    return null;
  }
}

export function hasPermission(user: AuthUser, required?: AdminPermission): boolean {
  if (!required) return true;
  if (user.permissions.includes('all')) return true;
  return user.permissions.includes(required);
}

export async function requireAdmin(
  cookies: AstroCookies,
  requiredPermission?: AdminPermission
): Promise<AuthUser | Response> {
  const user = await getSessionUser(cookies);
  if (!user) {
    return new Response(JSON.stringify({ error: 'No autorizado. Inicia sesión como administrador.' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }
  if (requiredPermission && !hasPermission(user, requiredPermission)) {
    return new Response(JSON.stringify({ error: 'Permisos insuficientes para realizar esta acción.' }), {
      status: 403,
      headers: { 'Content-Type': 'application/json' },
    });
  }
  return user;
}

export async function logAudit(params: {
  user: AuthUser | null;
  action: string;
  entityType: string;
  entityId?: string | number | null;
  details?: Record<string, unknown>;
}) {
  if (!isDatabaseConfigured()) return;
  try {
    const db = getDb();
    await db.insert(auditLogs).values({
      userId: params.user?.id ?? null,
      userName: params.user?.name ?? 'Sistema',
      action: params.action,
      entityType: params.entityType,
      entityId: params.entityId != null ? String(params.entityId) : null,
      detailsJson: params.details ? JSON.stringify(params.details) : null,
    });
  } catch (err) {
    console.error('[audit] Failed to log action:', err);
  }
}
