import type { APIRoute } from 'astro';
import { eq } from 'drizzle-orm';
import { getDb } from '../../../db';
import { users } from '../../../db/schema';
import { hashPassword, requireAdmin, revokeUserSessions, logAudit } from '../../../lib/auth';
import { updateUserSchema } from '../../../lib/validations';

export const PATCH: APIRoute = async ({ params, request, cookies }) => {
  const auth = await requireAdmin(cookies, 'users');
  if (auth instanceof Response) return auth;

  const id = Number(params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return new Response(JSON.stringify({ error: 'ID inválido' }), { status: 400 });
  }

  try {
    const body = await request.json();
    const parsed = updateUserSchema.safeParse(body);
    if (!parsed.success) {
      return new Response(JSON.stringify({ error: parsed.error.issues[0]?.message || 'Datos inválidos' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const d = parsed.data;
    const db = getDb();
    const updatePayload: Record<string, unknown> = {};
    if (d.name) updatePayload.name = d.name;
    if (d.roleId !== undefined) updatePayload.roleId = d.roleId;
    if (d.isActive !== undefined) {
      if (id === auth.id && d.isActive === false) {
        return new Response(JSON.stringify({ error: 'No puedes desactivar tu propia cuenta activa.' }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      updatePayload.isActive = d.isActive;
    }
    if (d.password) {
      updatePayload.passwordHash = hashPassword(d.password);
    }

    await db.update(users).set(updatePayload).where(eq(users.id, id));

    // Revoke existing sessions whenever password changes or account is disabled
    if (d.password || d.isActive === false) {
      await revokeUserSessions(id);
    }

    await logAudit({
      user: auth,
      action: d.password ? 'CHANGE_USER_PASSWORD' : 'UPDATE_USER',
      entityType: 'user',
      entityId: id,
      details: { changedPassword: Boolean(d.password), isActive: d.isActive },
    });

    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err) {
    console.error('[api/users PATCH]', err);
    return new Response(JSON.stringify({ error: 'Error actualizando usuario.' }), { status: 500 });
  }
};

export const DELETE: APIRoute = async ({ params, cookies }) => {
  const auth = await requireAdmin(cookies, 'users');
  if (auth instanceof Response) return auth;

  const id = Number(params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return new Response(JSON.stringify({ error: 'ID inválido' }), { status: 400 });
  }
  if (id === auth.id) {
    return new Response(JSON.stringify({ error: 'No puedes eliminar tu propia cuenta con sesión iniciada.' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  try {
    const db = getDb();
    await db.delete(users).where(eq(users.id, id));
    await logAudit({
      user: auth,
      action: 'DELETE_USER',
      entityType: 'user',
      entityId: id,
    });
    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err) {
    console.error('[api/users DELETE]', err);
    return new Response(JSON.stringify({ error: 'Error eliminando usuario.' }), { status: 500 });
  }
};
