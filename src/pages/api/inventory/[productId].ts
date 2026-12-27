import type { APIRoute } from 'astro';
import { eq } from 'drizzle-orm';
import { getDb } from '../../../db';
import { inventory } from '../../../db/schema';
import { requireAdmin, logAudit } from '../../../lib/auth';
import { updateInventorySchema } from '../../../lib/validations';

export const PATCH: APIRoute = async ({ params, request, cookies }) => {
  const auth = await requireAdmin(cookies, 'inventory');
  if (auth instanceof Response) return auth;

  const productId = Number(params.productId);
  if (!Number.isInteger(productId) || productId <= 0) {
    return new Response(JSON.stringify({ error: 'Producto inválido' }), { status: 400 });
  }

  try {
    const raw = await request.json();
    const parsed = updateInventorySchema.safeParse(raw);
    if (!parsed.success) {
      return new Response(JSON.stringify({ error: parsed.error.issues[0]?.message || 'Datos inválidos' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    const body = parsed.data;

    const db = getDb();
    const existing = await db.select().from(inventory).where(eq(inventory.productId, productId)).limit(1);

    const stockQuantity = body.stockQuantity ?? existing[0]?.stockQuantity ?? 0;
    const lowStockThreshold = body.lowStockThreshold ?? existing[0]?.lowStockThreshold ?? 5;

    if (existing.length > 0) {
      await db
        .update(inventory)
        .set({
          stockQuantity,
          lowStockThreshold,
          materialsNotes: body.materialsNotes ?? existing[0].materialsNotes,
          allowBackorder: body.allowBackorder ?? existing[0].allowBackorder,
        })
        .where(eq(inventory.productId, productId));
    } else {
      await db.insert(inventory).values({
        productId,
        stockQuantity,
        lowStockThreshold,
        materialsNotes: body.materialsNotes || '',
        allowBackorder: Boolean(body.allowBackorder),
      });
    }

    await logAudit({
      user: auth,
      action: 'UPDATE_INVENTORY',
      entityType: 'inventory',
      entityId: productId,
      details: { stockQuantity, lowStockThreshold },
    });

    return new Response(JSON.stringify({ ok: true, stockQuantity, lowStockThreshold }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err) {
    console.error('[api/inventory PATCH]', err);
    return new Response(JSON.stringify({ error: 'No se pudo actualizar el inventario.' }), { status: 500 });
  }
};
