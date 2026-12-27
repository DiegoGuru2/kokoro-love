import type { APIRoute } from 'astro';
import { eq } from 'drizzle-orm';
import { getDb } from '../../../db';
import { products, productImages, productVariants, inventory } from '../../../db/schema';
import { getSessionUser, requireAdmin, logAudit } from '../../../lib/auth';
import { getProducts } from '../../../lib/store';
import { productSchema, slugify } from '../../../lib/validations';

export const GET: APIRoute = async ({ url, cookies }) => {
  const admin = await getSessionUser(cookies);
  const all = url.searchParams.get('all') === 'true' && Boolean(admin);
  const data = await getProducts(!all);
  // Never leak internal costPrice to unauthenticated public callers
  const safe = admin ? data : data.map(({ costPrice: _hidden, ...rest }) => ({ ...rest, costPrice: null }));
  return new Response(JSON.stringify(safe), {
    status: 200,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });
};

export const POST: APIRoute = async ({ request, cookies }) => {
  const auth = await requireAdmin(cookies, 'products');
  if (auth instanceof Response) return auth;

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
    const baseSlug = data.slug ? slugify(data.slug) : slugify(data.name);
    const uniqueSuffix = Date.now().toString().slice(-4);
    const existingSlug = await db.select().from(products).where(eq(products.slug, baseSlug)).limit(1);
    const slug = existingSlug.length > 0 ? `${baseSlug}-${uniqueSuffix}` : baseSlug;
    const sku = (data.sku || `KKR-${uniqueSuffix}-${Math.floor(Math.random() * 90 + 10)}`).toUpperCase();

    await db.insert(products).values({
      categoryId: data.categoryId ?? null,
      name: data.name,
      slug,
      sku,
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
    });

    const [created] = await db.select().from(products).where(eq(products.slug, slug)).limit(1);

    // Save primary image + additional gallery images
    const gallery = [data.imageUrl, ...(data.galleryImages || []).filter((u) => u && u !== data.imageUrl)];
    for (let idx = 0; idx < gallery.length; idx++) {
      await db.insert(productImages).values({
        productId: created.id,
        imageUrl: gallery[idx],
        altText: data.name,
        sortOrder: idx,
        isPrimary: idx === 0,
      });
    }

    await db.insert(inventory).values({
      productId: created.id,
      stockQuantity: data.stockQuantity,
      lowStockThreshold: data.lowStockThreshold,
      materialsNotes: data.materialsNotes || '',
      allowBackorder: false,
    });

    if (data.variants && data.variants.length > 0) {
      for (const v of data.variants) {
        await db.insert(productVariants).values({
          productId: created.id,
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
      action: 'CREATE_PRODUCT',
      entityType: 'product',
      entityId: created.id,
      details: { name: data.name, price: data.price, sku },
    });

    return new Response(JSON.stringify({ ok: true, id: created.id, slug }), {
      status: 201,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err) {
    console.error('[api/products POST]', err);
    return new Response(JSON.stringify({ error: 'No se pudo crear el producto.' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};
