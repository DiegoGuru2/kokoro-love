import type { APIRoute } from 'astro';
import { and, eq, sql } from 'drizzle-orm';
import { getDb, isDatabaseConfigured } from '../../../db';
import {
  orders,
  orderItems,
  customizations,
  customers,
  products,
  productVariants,
  inventory,
  promotions,
  payments,
} from '../../../db/schema';
import { requireAdmin } from '../../../lib/auth';
import { checkRateLimit, getClientIp, rateLimitResponse } from '../../../lib/security';
import { getOrdersWithDetails, getStoreSettings } from '../../../lib/store';
import { createOrderSchema } from '../../../lib/validations';

export const GET: APIRoute = async ({ cookies }) => {
  const auth = await requireAdmin(cookies, 'orders');
  if (auth instanceof Response) return auth;

  try {
    const list = await getOrdersWithDetails();
    return new Response(JSON.stringify(list), {
      status: 200,
      headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
    });
  } catch (err) {
    console.error('[api/orders GET]', err);
    return new Response(JSON.stringify({ error: 'Error cargando pedidos.' }), { status: 500 });
  }
};

export const POST: APIRoute = async ({ request }) => {
  if (!isDatabaseConfigured()) {
    return new Response(JSON.stringify({ error: 'Base de datos TiDB no disponible.' }), {
      status: 503,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  // Anti-spam / inventory-drain protection: max 10 orders per IP per 15 min
  const ip = getClientIp(request);
  const limit = checkRateLimit({
    bucket: 'create_order',
    key: ip,
    maxRequests: 10,
    windowMs: 15 * 60 * 1000,
  });
  if (!limit.allowed) {
    return rateLimitResponse(limit.retryAfterSec, 'Has enviado varios pedidos seguidos. Intenta nuevamente en unos minutos.');
  }

  try {
    const body = await request.json();
    const parsed = createOrderSchema.safeParse(body);
    if (!parsed.success) {
      return new Response(
        JSON.stringify({ error: parsed.error.issues[0]?.message || 'Revisa los datos del pedido.' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const input = parsed.data;
    const db = getDb();
    const storeSettings = await getStoreSettings();

    // Resolve products, variants, and stock STRICTLY from TiDB (never trust client prices or modifiers!)
    const resolvedItems: Array<{
      productId: number;
      productName: string;
      productImage: string;
      variantName: string | null;
      quantity: number;
      unitPrice: number;
      totalPrice: number;
      customization: typeof input.items[number]['customization'];
    }> = [];

    let subtotal = 0;

    for (const item of input.items) {
      const [prod] = await db
        .select()
        .from(products)
        .where(and(eq(products.id, item.productId), eq(products.isActive, true)))
        .limit(1);

      if (!prod) {
        return new Response(
          JSON.stringify({ error: `Uno de los productos seleccionados ya no está disponible.` }),
          { status: 400, headers: { 'Content-Type': 'application/json' } }
        );
      }

      // Check real stock in TiDB
      const [inv] = await db.select().from(inventory).where(eq(inventory.productId, prod.id)).limit(1);
      if (inv && !inv.allowBackorder && inv.stockQuantity < item.quantity) {
        return new Response(
          JSON.stringify({
            error: `Stock insuficiente para "${prod.name}" (disponible: ${inv.stockQuantity}).`,
          }),
          { status: 400, headers: { 'Content-Type': 'application/json' } }
        );
      }

      // Look up variant price modifier directly from TiDB (anti-price-tampering!)
      let serverPriceModifier = 0;
      let resolvedVariantName: string | null = null;
      const productVariantRows = await db
        .select()
        .from(productVariants)
        .where(and(eq(productVariants.productId, prod.id), eq(productVariants.isActive, true)));

      if (item.variantName && productVariantRows.length > 0) {
        const matchedVariant = productVariantRows.find((v) => v.name === item.variantName);
        if (matchedVariant) {
          serverPriceModifier = Math.max(0, Number(matchedVariant.priceModifier || 0));
          resolvedVariantName = matchedVariant.name;
        } else {
          // Variant name did not match any active DB variant; default safely to base variant
          resolvedVariantName = productVariantRows[0].name;
          serverPriceModifier = Math.max(0, Number(productVariantRows[0].priceModifier || 0));
        }
      }

      const unitPrice = Number((Number(prod.price) + serverPriceModifier).toFixed(2));
      const totalPrice = Number((unitPrice * item.quantity).toFixed(2));
      subtotal += totalPrice;

      resolvedItems.push({
        productId: prod.id,
        productName: prod.name,
        productImage: prod.imageUrl,
        variantName: resolvedVariantName,
        quantity: item.quantity,
        unitPrice,
        totalPrice,
        customization: item.customization || null,
      });
    }

    subtotal = Number(subtotal.toFixed(2));

    // Validate promo code server-side
    let discountAmount = 0;
    let appliedPromoCode: string | null = null;
    if (input.promoCode && input.promoCode.trim()) {
      const cleanCode = input.promoCode.trim().toUpperCase();
      const [promo] = await db.select().from(promotions).where(eq(promotions.code, cleanCode)).limit(1);
      if (
        promo &&
        promo.isActive &&
        (!promo.endsAt || new Date(promo.endsAt) >= new Date()) &&
        (promo.usageLimit === null || promo.usageCount < promo.usageLimit) &&
        subtotal >= Number(promo.minOrderAmount || 0)
      ) {
        const val = Number(promo.discountValue);
        discountAmount =
          promo.discountType === 'percentage'
            ? Number(((subtotal * val) / 100).toFixed(2))
            : Math.min(subtotal, val);
        appliedPromoCode = promo.code;

        await db
          .update(promotions)
          .set({ usageCount: sql`${promotions.usageCount} + 1` })
          .where(eq(promotions.id, promo.id));
      }
    }

    const freeThreshold = Number(storeSettings.free_delivery_threshold || 65);
    const stdFee = Number(storeSettings.delivery_fee_standard || 4.5);
    const deliveryFee = subtotal - discountAmount >= freeThreshold ? 0 : stdFee;
    const total = Number(Math.max(0, subtotal - discountAmount + deliveryFee).toFixed(2));

    // Upsert customer by phone
    const cleanPhone = input.customerPhone.trim();
    let [customer] = await db.select().from(customers).where(eq(customers.phone, cleanPhone)).limit(1);
    if (customer) {
      await db
        .update(customers)
        .set({
          fullName: input.customerName.trim(),
          email: input.customerEmail || customer.email,
          city: input.deliveryCity,
          address: input.deliveryAddress,
          totalOrders: customer.totalOrders + 1,
          totalSpent: (Number(customer.totalSpent) + total).toFixed(2),
        })
        .where(eq(customers.id, customer.id));
    } else {
      await db.insert(customers).values({
        fullName: input.customerName.trim(),
        email: input.customerEmail || null,
        phone: cleanPhone,
        city: input.deliveryCity,
        address: input.deliveryAddress,
        totalOrders: 1,
        totalSpent: total.toFixed(2),
      });
      [customer] = await db.select().from(customers).where(eq(customers.phone, cleanPhone)).limit(1);
    }

    const randomSuffix = Math.floor(10000 + Math.random() * 89999);
    const orderCode = `KKR-${new Date().getFullYear()}-${randomSuffix}`;

    await db.insert(orders).values({
      orderCode,
      customerId: customer?.id ?? null,
      customerName: input.customerName.trim(),
      customerPhone: cleanPhone,
      customerEmail: input.customerEmail || null,
      deliveryAddress: input.deliveryAddress.trim(),
      deliveryCity: input.deliveryCity,
      deliveryDate: input.deliveryDate,
      deliveryTimeSlot: input.deliveryTimeSlot,
      occasion: input.occasion || 'Ocasión Especial',
      status: 'pendiente',
      paymentStatus: 'pendiente',
      paymentMethod: input.paymentMethod,
      subtotal: subtotal.toFixed(2),
      discountAmount: discountAmount.toFixed(2),
      deliveryFee: deliveryFee.toFixed(2),
      total: total.toFixed(2),
      promoCode: appliedPromoCode,
      notes: input.notes || null,
      whatsappSent: true,
    });

    const [createdOrder] = await db.select().from(orders).where(eq(orders.orderCode, orderCode)).limit(1);

    for (const item of resolvedItems) {
      let customizationId: number | null = null;
      if (
        item.customization &&
        (item.customization.recipientName ||
          item.customization.cardMessage ||
          item.customization.ribbonColor ||
          item.customization.presentationType)
      ) {
        const res = await db.insert(customizations).values({
          orderId: createdOrder.id,
          productId: item.productId,
          recipientName: item.customization.recipientName || null,
          cardMessage: item.customization.cardMessage || null,
          ribbonColor: item.customization.ribbonColor || null,
          presentationType: item.customization.presentationType || null,
          deliveryDate: item.customization.deliveryDate || input.deliveryDate,
          extraNotes: item.customization.extraNotes || null,
        });
        customizationId = Number(res[0]?.insertId || 0) || null;
      }

      await db.insert(orderItems).values({
        orderId: createdOrder.id,
        productId: item.productId,
        productName: item.productName,
        productImage: item.productImage,
        variantName: item.variantName,
        quantity: item.quantity,
        unitPrice: item.unitPrice.toFixed(2),
        totalPrice: item.totalPrice.toFixed(2),
        customizationId,
      });

      await db
        .update(inventory)
        .set({
          stockQuantity: sql`GREATEST(0, ${inventory.stockQuantity} - ${item.quantity})`,
        })
        .where(eq(inventory.productId, item.productId));
    }

    await db.insert(payments).values({
      orderId: createdOrder.id,
      amount: total.toFixed(2),
      method: input.paymentMethod,
      status: 'pendiente',
      reference: orderCode,
    });

    const lines: string[] = [
      storeSettings.whatsapp_greeting || '¡Hola Kokoro Love! Quiero confirmar mi pedido:',
      '',
      `*Pedido:* ${orderCode}`,
      `*Cliente:* ${input.customerName}`,
      `*WhatsApp:* ${cleanPhone}`,
      `*Entrega:* ${input.deliveryCity} — ${input.deliveryAddress}`,
      `*Fecha y horario:* ${input.deliveryDate} (${input.deliveryTimeSlot})`,
      input.occasion ? `*Ocasión:* ${input.occasion}` : '',
      '',
      '*Detalle de productos:*',
    ].filter((l) => l !== undefined);

    for (const item of resolvedItems) {
      lines.push(
        `• ${item.quantity}x ${item.productName}${item.variantName ? ` (${item.variantName})` : ''} — $${item.totalPrice.toFixed(2)}`
      );
      if (item.customization?.recipientName) lines.push(`   Para: ${item.customization.recipientName}`);
      if (item.customization?.ribbonColor) lines.push(`   Color / lazo: ${item.customization.ribbonColor}`);
      if (item.customization?.presentationType) lines.push(`   Presentación: ${item.customization.presentationType}`);
      if (item.customization?.cardMessage) lines.push(`   Dedicatoria: "${item.customization.cardMessage}"`);
    }

    lines.push('');
    lines.push(`Subtotal: $${subtotal.toFixed(2)}`);
    if (discountAmount > 0) lines.push(`Descuento (${appliedPromoCode}): -$${discountAmount.toFixed(2)}`);
    lines.push(`Envío: ${deliveryFee === 0 ? 'GRATIS' : `$${deliveryFee.toFixed(2)}`}`);
    lines.push(`*TOTAL: $${total.toFixed(2)} USD*`);
    if (input.notes) lines.push(`Notas: ${input.notes}`);

    const waPhone = (storeSettings.whatsapp_number || '593990000000').replace(/\D/g, '');
    const whatsappUrl = `https://wa.me/${waPhone}?text=${encodeURIComponent(lines.filter(Boolean).join('\n'))}`;

    return new Response(
      JSON.stringify({
        ok: true,
        orderId: createdOrder.id,
        orderCode,
        subtotal,
        discountAmount,
        deliveryFee,
        total,
        whatsappUrl,
      }),
      { status: 201, headers: { 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    console.error('[api/orders POST]', err);
    return new Response(JSON.stringify({ error: 'No se pudo registrar el pedido. Intenta nuevamente.' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};
