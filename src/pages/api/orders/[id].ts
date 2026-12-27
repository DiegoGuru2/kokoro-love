import type { APIRoute } from 'astro';
import { eq } from 'drizzle-orm';
import { getDb } from '../../../db';
import { orders, payments } from '../../../db/schema';
import { requireAdmin, logAudit } from '../../../lib/auth';
import { updateOrderSchema } from '../../../lib/validations';

export const PATCH: APIRoute = async ({ params, request, cookies }) => {
  const auth = await requireAdmin(cookies, 'orders');
  if (auth instanceof Response) return auth;

  const id = Number(params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return new Response(JSON.stringify({ error: 'ID inválido' }), { status: 400 });
  }

  try {
    const body = await request.json();
    const parsed = updateOrderSchema.safeParse(body);
    if (!parsed.success) {
      return new Response(JSON.stringify({ error: 'Datos inválidos' }), { status: 400 });
    }

    const db = getDb();
    const updateData: Record<string, unknown> = {};
    if (parsed.data.status) updateData.status = parsed.data.status;
    if (parsed.data.paymentStatus) updateData.paymentStatus = parsed.data.paymentStatus;
    if (parsed.data.notes !== undefined) updateData.notes = parsed.data.notes;

    await db.update(orders).set(updateData).where(eq(orders.id, id));

    if (parsed.data.paymentStatus) {
      await db
        .update(payments)
        .set({
          status: parsed.data.paymentStatus,
          paidAt: parsed.data.paymentStatus === 'pagado' ? new Date() : null,
        })
        .where(eq(payments.orderId, id));
    }

    await logAudit({
      user: auth,
      action: 'UPDATE_ORDER',
      entityType: 'order',
      entityId: id,
      details: parsed.data,
    });

    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err) {
    console.error('[api/orders PATCH]', err);
    return new Response(JSON.stringify({ error: 'Error actualizando pedido.' }), { status: 500 });
  }
};

export const DELETE: APIRoute = async ({ params, cookies }) => {
  const auth = await requireAdmin(cookies, 'orders');
  if (auth instanceof Response) return auth;

  const id = Number(params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return new Response(JSON.stringify({ error: 'ID inválido' }), { status: 400 });
  }

  try {
    const db = getDb();
    await db.delete(orders).where(eq(orders.id, id));
    await logAudit({
      user: auth,
      action: 'DELETE_ORDER',
      entityType: 'order',
      entityId: id,
    });
    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err) {
    console.error('[api/orders DELETE]', err);
    return new Response(JSON.stringify({ error: 'Error eliminando pedido.' }), { status: 500 });
  }
};
