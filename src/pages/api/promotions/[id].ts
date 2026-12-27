import type { APIRoute } from 'astro';
import { eq } from 'drizzle-orm';
import { getDb } from '../../../db';
import { promotions } from '../../../db/schema';
import { requireAdmin, logAudit } from '../../../lib/auth';
import { promotionSchema } from '../../../lib/validations';

export const PUT: APIRoute = async ({ params, request, cookies }) => {
  const auth = await requireAdmin(cookies, 'promotions');
  if (auth instanceof Response) return auth;

  const id = Number(params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return new Response(JSON.stringify({ error: 'ID inválido' }), { status: 400 });
  }

  try {
    const body = await request.json();
    const parsed = promotionSchema.safeParse(body);
    if (!parsed.success) {
      return new Response(JSON.stringify({ error: parsed.error.issues[0]?.message || 'Datos inválidos' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const d = parsed.data;
    const db = getDb();
    await db
      .update(promotions)
      .set({
        code: d.code,
        title: d.title,
        description: d.description || '',
        discountType: d.discountType,
        discountValue: d.discountValue.toFixed(2),
        minOrderAmount: d.minOrderAmount.toFixed(2),
        usageLimit: d.usageLimit ?? null,
        endsAt: d.endsAt ? new Date(d.endsAt) : null,
        isActive: d.isActive,
      })
      .where(eq(promotions.id, id));

    await logAudit({
      user: auth,
      action: 'UPDATE_PROMOTION',
      entityType: 'promotion',
      entityId: id,
      details: { code: d.code, isActive: d.isActive },
    });

    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err) {
    console.error('[api/promotions PUT]', err);
    return new Response(JSON.stringify({ error: 'Error actualizando promoción.' }), { status: 500 });
  }
};

export const DELETE: APIRoute = async ({ params, cookies }) => {
  const auth = await requireAdmin(cookies, 'promotions');
  if (auth instanceof Response) return auth;

  const id = Number(params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return new Response(JSON.stringify({ error: 'ID inválido' }), { status: 400 });
  }

  try {
    const db = getDb();
    await db.delete(promotions).where(eq(promotions.id, id));
    await logAudit({
      user: auth,
      action: 'DELETE_PROMOTION',
      entityType: 'promotion',
      entityId: id,
    });
    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err) {
    console.error('[api/promotions DELETE]', err);
    return new Response(JSON.stringify({ error: 'Error eliminando promoción.' }), { status: 500 });
  }
};
