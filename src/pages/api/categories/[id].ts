import type { APIRoute } from 'astro';
import { eq } from 'drizzle-orm';
import { getDb } from '../../../db';
import { categories } from '../../../db/schema';
import { requireAdmin, logAudit } from '../../../lib/auth';
import { categorySchema, slugify } from '../../../lib/validations';

export const PUT: APIRoute = async ({ params, request, cookies }) => {
  const auth = await requireAdmin(cookies, 'categories');
  if (auth instanceof Response) return auth;

  const id = Number(params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return new Response(JSON.stringify({ error: 'ID inválido' }), { status: 400 });
  }

  try {
    const body = await request.json();
    const parsed = categorySchema.safeParse(body);
    if (!parsed.success) {
      return new Response(JSON.stringify({ error: parsed.error.issues[0]?.message || 'Datos inválidos' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const db = getDb();
    const slug = parsed.data.slug ? slugify(parsed.data.slug) : slugify(parsed.data.name);

    await db
      .update(categories)
      .set({
        name: parsed.data.name,
        slug,
        description: parsed.data.description || '',
        imageUrl: parsed.data.imageUrl || '/images/cat-combos.jpg',
        displayOrder: parsed.data.displayOrder,
        isActive: parsed.data.isActive,
      })
      .where(eq(categories.id, id));

    await logAudit({
      user: auth,
      action: 'UPDATE_CATEGORY',
      entityType: 'category',
      entityId: id,
      details: { name: parsed.data.name },
    });

    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err) {
    console.error('[api/categories PUT]', err);
    return new Response(JSON.stringify({ error: 'Error actualizando categoría.' }), { status: 500 });
  }
};

export const DELETE: APIRoute = async ({ params, cookies }) => {
  const auth = await requireAdmin(cookies, 'categories');
  if (auth instanceof Response) return auth;

  const id = Number(params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return new Response(JSON.stringify({ error: 'ID inválido' }), { status: 400 });
  }

  try {
    const db = getDb();
    await db.delete(categories).where(eq(categories.id, id));
    await logAudit({
      user: auth,
      action: 'DELETE_CATEGORY',
      entityType: 'category',
      entityId: id,
    });
    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err) {
    console.error('[api/categories DELETE]', err);
    return new Response(JSON.stringify({ error: 'Error eliminando categoría.' }), { status: 500 });
  }
};
