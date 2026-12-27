import type { APIRoute } from 'astro';
import { getDb } from '../../../db';
import { categories } from '../../../db/schema';
import { getSessionUser, requireAdmin, logAudit } from '../../../lib/auth';
import { getCategories } from '../../../lib/store';
import { categorySchema, slugify } from '../../../lib/validations';

export const GET: APIRoute = async ({ url, cookies }) => {
  const admin = await getSessionUser(cookies);
  const all = url.searchParams.get('all') === 'true' && Boolean(admin);
  const data = await getCategories(!all);
  return new Response(JSON.stringify(data), {
    status: 200,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });
};

export const POST: APIRoute = async ({ request, cookies }) => {
  const auth = await requireAdmin(cookies, 'categories');
  if (auth instanceof Response) return auth;

  try {
    const body = await request.json();
    const parsed = categorySchema.safeParse(body);
    if (!parsed.success) {
      return new Response(
        JSON.stringify({ error: parsed.error.issues[0]?.message || 'Datos inválidos' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const db = getDb();
    const slug = parsed.data.slug ? slugify(parsed.data.slug) : slugify(parsed.data.name);

    await db.insert(categories).values({
      name: parsed.data.name,
      slug,
      description: parsed.data.description || '',
      imageUrl: parsed.data.imageUrl || '/images/cat-combos.jpg',
      displayOrder: parsed.data.displayOrder,
      isActive: parsed.data.isActive,
    });

    await logAudit({
      user: auth,
      action: 'CREATE_CATEGORY',
      entityType: 'category',
      entityId: slug,
      details: { name: parsed.data.name },
    });

    const list = await getCategories(false);
    return new Response(JSON.stringify({ ok: true, categories: list }), {
      status: 201,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err) {
    console.error('[api/categories POST]', err);
    return new Response(JSON.stringify({ error: 'No se pudo crear la categoría (verifica que el slug sea único).' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};
