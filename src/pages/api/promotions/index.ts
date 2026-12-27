import type { APIRoute } from 'astro';
import { getDb } from '../../../db';
import { promotions } from '../../../db/schema';
import { getSessionUser, requireAdmin, logAudit } from '../../../lib/auth';
import { getPromotions } from '../../../lib/store';
import { promotionSchema } from '../../../lib/validations';

export const GET: APIRoute = async ({ url, cookies }) => {
  const admin = await getSessionUser(cookies);
  const all = url.searchParams.get('all') === 'true' && Boolean(admin);
  const list = await getPromotions(!all);
  return new Response(JSON.stringify(list), {
    status: 200,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });
};

export const POST: APIRoute = async ({ request, cookies }) => {
  const auth = await requireAdmin(cookies, 'promotions');
  if (auth instanceof Response) return auth;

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
    await db.insert(promotions).values({
      code: d.code,
      title: d.title,
      description: d.description || '',
      discountType: d.discountType,
      discountValue: d.discountValue.toFixed(2),
      minOrderAmount: d.minOrderAmount.toFixed(2),
      usageLimit: d.usageLimit ?? null,
      endsAt: d.endsAt ? new Date(d.endsAt) : null,
      isActive: d.isActive,
    });

    await logAudit({
      user: auth,
      action: 'CREATE_PROMOTION',
      entityType: 'promotion',
      entityId: d.code,
      details: { title: d.title, discountType: d.discountType, discountValue: d.discountValue },
    });

    return new Response(JSON.stringify({ ok: true }), {
      status: 201,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err) {
    console.error('[api/promotions POST]', err);
    return new Response(JSON.stringify({ error: 'No se pudo crear la promoción (verifica que el código no exista).' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};
