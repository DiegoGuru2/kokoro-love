import type { APIRoute } from 'astro';
import { eq } from 'drizzle-orm';
import { getDb } from '../../../db';
import { users } from '../../../db/schema';
import { hashPassword, requireAdmin, logAudit } from '../../../lib/auth';
import { getAdminUsersAndRoles } from '../../../lib/store';
import { createUserSchema } from '../../../lib/validations';

export const GET: APIRoute = async ({ cookies }) => {
  const auth = await requireAdmin(cookies, 'users');
  if (auth instanceof Response) return auth;

  const data = await getAdminUsersAndRoles();
  return new Response(JSON.stringify(data), {
    status: 200,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });
};

export const POST: APIRoute = async ({ request, cookies }) => {
  const auth = await requireAdmin(cookies, 'users');
  if (auth instanceof Response) return auth;

  try {
    const body = await request.json();
    const parsed = createUserSchema.safeParse(body);
    if (!parsed.success) {
      return new Response(JSON.stringify({ error: parsed.error.issues[0]?.message || 'Datos inválidos' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const d = parsed.data;
    const db = getDb();
    const existing = await db.select().from(users).where(eq(users.email, d.email)).limit(1);
    if (existing.length > 0) {
      return new Response(JSON.stringify({ error: 'Ya existe un usuario registrado con ese correo.' }), {
        status: 409,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const res = await db.insert(users).values({
      name: d.name,
      email: d.email,
      passwordHash: hashPassword(d.password),
      roleId: d.roleId ?? null,
      isActive: d.isActive,
    });
    const insertedId = Number(res[0]?.insertId || 0);

    await logAudit({
      user: auth,
      action: 'CREATE_USER',
      entityType: 'user',
      entityId: insertedId,
      details: { email: d.email, name: d.name },
    });

    return new Response(JSON.stringify({ ok: true, id: insertedId }), {
      status: 201,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err) {
    console.error('[api/users POST]', err);
    return new Response(JSON.stringify({ error: 'No se pudo crear el usuario.' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};
