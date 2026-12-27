import type { APIRoute } from 'astro';
import { eq } from 'drizzle-orm';
import { getDb } from '../../../db';
import { products, productImages, productVariants, inventory } from '../../../db/schema';
import { requireAdmin, logAudit } from '../../../lib/auth';
import { productSchema, quickProductPatchSchema, slugify } from '../../../lib/validations';

export const PUT: APIRoute = async ({ params, request, cookies }) => {
  const auth = await requireAdmin(cookies, 'products');
  if (auth instanceof Response) return auth;

  const id = Number(params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return new Response(JSON.stringify({ error: 'ID inválido' }), { status: 400 });
  }

  try {
    const body = await request.json();
    const parsed = productSchema.safeParse(body);
    if (!parsed.success) {
      return new Response(
        JSON.stringify({ error: parsed.error.issues[0]?.message || 'Datos del producto inválidos' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const data = parsed.data;
    const db = getDb();

    const updatePayload: Record<string, unknown> = {
      categoryId: data.categoryId ?? null,
      name: data.name,
      shortDescription: data.shortDescription || '',
      description: data.description || '',
      price: data.price.toFixed(2),
      compareAtPrice: data.compareAtPrice ? data.compareAtPrice.toFixed(2) : null,
      costPrice: data.costPrice != null ? data.costPrice.toFixed(2) : null,
      imageUrl: data.imageUrl,
      occasionsJson: JSON.stringify(data.occasions),
      customizable: data.customizable,
      isFeatured: data.isFeatured,
      isBestseller: data.isBestseller,
      isActive: data.isActive,
    };
    if (data.slug) updatePayload.slug = slugify(data.slug);
    if (data.sku) updatePayload.sku = data.sku.toUpperCase();

    await db.update(products).set(updatePayload).where(eq(products.id, id));

    const existingInv = await db.select().from(inventory).where(eq(inventory.productId, id)).limit(1);
    if (existingInv.length > 0) {
      await db
        .update(inventory)
        .set({
          stockQuantity: data.stockQuantity,
          lowStockThreshold: data.lowStockThreshold,
          materialsNotes: data.materialsNotes || '',
        })
        .where(eq(inventory.productId, id));
    } else {
      await db.insert(inventory).values({
        productId: id,
        stockQuantity: data.stockQuantity,
        lowStockThreshold: data.lowStockThreshold,
        materialsNotes: data.materialsNotes || '',
      });
    }

    // Rebuild gallery images cleanly
    await db.delete(productImages).where(eq(productImages.productId, id));
    const gallery = [data.imageUrl, ...(data.galleryImages || []).filter((u) => u && u !== data.imageUrl)];
    for (let idx = 0; idx < gallery.length; idx++) {
      await db.insert(productImages).values({
        productId: id,
        imageUrl: gallery[idx],
        altText: data.name,
        sortOrder: idx,
        isPrimary: idx === 0,
      });
    }

    if (data.variants) {
      await db.delete(productVariants).where(eq(productVariants.productId, id));
      for (const v of data.variants) {
        await db.insert(productVariants).values({
          productId: id,
          name: v.name,
          priceModifier: v.priceModifier.toFixed(2),
          colorHex: v.colorHex || null,
          stock: v.stock,
          isActive: true,
        });
      }
    }

    await logAudit({
      user: auth,
      action: 'UPDATE_PRODUCT',
      entityType: 'product',
      entityId: id,
      details: { name: data.name, price: data.price, stock: data.stockQuantity },
    });

    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err) {
    console.error('[api/products PUT]', err);
    return new Response(JSON.stringify({ error: 'No se pudo actualizar el producto.' }), { status: 500 });
  }
};

// Fast inline update for prices, cost, stock, and status toggles
export const PATCH: APIRoute = async ({ params, request, cookies }) => {
  const auth = await requireAdmin(cookies, 'products');
  if (auth instanceof Response) return auth;

  const id = Number(params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return new Response(JSON.stringify({ error: 'ID inválido' }), { status: 400 });
  }

  try {
    const body = await request.json();
    const parsed = quickProductPatchSchema.safeParse(body);
    if (!parsed.success) {
      return new Response(JSON.stringify({ error: parsed.error.issues[0]?.message || 'Datos inválidos' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const d = parsed.data;
    const db = getDb();
    const prodPatch: Record<string, unknown> = {};
    if (d.price !== undefined) prodPatch.price = d.price.toFixed(2);
    if (d.compareAtPrice !== undefined) prodPatch.compareAtPrice = d.compareAtPrice ? d.compareAtPrice.toFixed(2) : null;
    if (d.costPrice !== undefined) prodPatch.costPrice = d.costPrice != null ? d.costPrice.toFixed(2) : null;
    if (d.isActive !== undefined) prodPatch.isActive = d.isActive;
    if (d.isFeatured !== undefined) prodPatch.isFeatured = d.isFeatured;
    if (d.isBestseller !== undefined) prodPatch.isBestseller = d.isBestseller;

    if (Object.keys(prodPatch).length > 0) {
      await db.update(products).set(prodPatch).where(eq(products.id, id));
    }

    if (d.stockQuantity !== undefined) {
      const existingInv = await db.select().from(inventory).where(eq(inventory.productId, id)).limit(1);
      if (existingInv.length > 0) {
        await db.update(inventory).set({ stockQuantity: d.stockQuantity }).where(eq(inventory.productId, id));
      } else {
        await db.insert(inventory).values({ productId: id, stockQuantity: d.stockQuantity, lowStockThreshold: 5 });
      }
    }

    await logAudit({
      user: auth,
      action: 'QUICK_UPDATE_PRICING',
      entityType: 'product',
      entityId: id,
      details: d,
    });

    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err) {
    console.error('[api/products PATCH]', err);
    return new Response(JSON.stringify({ error: 'No se pudo actualizar precio/stock.' }), { status: 500 });
  }
};

export const DELETE: APIRoute = async ({ params, cookies }) => {
  const auth = await requireAdmin(cookies, 'products');
  if (auth instanceof Response) return auth;

  const id = Number(params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return new Response(JSON.stringify({ error: 'ID inválido' }), { status: 400 });
  }

  try {
    const db = getDb();
    await db.delete(products).where(eq(products.id, id));
    await logAudit({
      user: auth,
      action: 'DELETE_PRODUCT',
      entityType: 'product',
      entityId: id,
    });
    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err) {
    console.error('[api/products DELETE]', err);
    return new Response(JSON.stringify({ error: 'No se pudo eliminar el producto.' }), { status: 500 });
  }
};
