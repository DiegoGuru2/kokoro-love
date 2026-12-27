import type { APIRoute } from 'astro';
import { eq } from 'drizzle-orm';
import { getDb, isDatabaseConfigured } from '../../../db';
import { promotions } from '../../../db/schema';
import { checkRateLimit, getClientIp, rateLimitResponse } from '../../../lib/security';

export const POST: APIRoute = async ({ request }) => {
  if (!isDatabaseConfigured()) {
    return new Response(JSON.stringify({ valid: false, error: 'Servicio no disponible.' }), { status: 503 });
  }

  const limit = checkRateLimit({
    bucket: 'promo_validate',
    key: getClientIp(request),
    maxRequests: 25,
    windowMs: 10 * 60 * 1000,
  });
  if (!limit.allowed) {
    return rateLimitResponse(limit.retryAfterSec, 'Demasiadas consultas de cupones. Espera un momento.');
  }

  try {
    const { code, subtotal } = (await request.json()) as { code?: string; subtotal?: number };
    const cleanCode = String(code || '').trim().toUpperCase().slice(0, 48);
    const orderSubtotal = Math.max(0, Number(subtotal || 0));

    if (!cleanCode) {
      return new Response(JSON.stringify({ valid: false, error: 'Ingresa un código promocional.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const db = getDb();
    const [promo] = await db.select().from(promotions).where(eq(promotions.code, cleanCode)).limit(1);

    if (!promo || !promo.isActive) {
      return new Response(JSON.stringify({ valid: false, error: 'Este código no es válido o ha expirado.' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    if (promo.endsAt && new Date(promo.endsAt) < new Date()) {
      return new Response(JSON.stringify({ valid: false, error: 'Este código promocional ya caducó.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    if (promo.usageLimit !== null && promo.usageCount >= promo.usageLimit) {
      return new Response(JSON.stringify({ valid: false, error: 'Este código alcanzó su límite de usos.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const minAmount = Number(promo.minOrderAmount || 0);
    if (orderSubtotal < minAmount) {
      return new Response(
        JSON.stringify({
          valid: false,
          error: `Compra mínima de $${minAmount.toFixed(2)} para aplicar ${promo.code}.`,
        }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const val = Number(promo.discountValue);
    const discountAmount =
      promo.discountType === 'percentage'
        ? Number(((orderSubtotal * val) / 100).toFixed(2))
        : Math.min(orderSubtotal, val);

    return new Response(
      JSON.stringify({
        valid: true,
        code: promo.code,
        title: promo.title,
        discountType: promo.discountType,
        discountValue: val,
        discountAmount,
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    console.error('[api/promotions/validate]', err);
    return new Response(JSON.stringify({ valid: false, error: 'No se pudo validar el código.' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};
