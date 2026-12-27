import type { APIRoute } from 'astro';
import { eq } from 'drizzle-orm';
import { getDb, isDatabaseConfigured } from '../../../db';
import { mediaAssets } from '../../../db/schema';
import { requireAdmin, logAudit } from '../../../lib/auth';
import { isSafeMediaUrl } from '../../../lib/security';

export const GET: APIRoute = async ({ params }) => {
  if (!isDatabaseConfigured()) {
    return new Response('Not configured', { status: 503 });
  }
  const id = Number(params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return new Response('Invalid media ID', { status: 400 });
  }

  try {
    const db = getDb();
    const [asset] = await db.select().from(mediaAssets).where(eq(mediaAssets.id, id)).limit(1);
    if (!asset) {
      return new Response('Image not found', { status: 404 });
    }

    if (asset.storageProvider === 'tidb' && asset.dataBase64) {
      const allowedMimes = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
      const safeMime = allowedMimes.has(asset.mimeType) ? asset.mimeType : 'image/jpeg';
      const buffer = Buffer.from(asset.dataBase64, 'base64');
      return new Response(buffer, {
        status: 200,
        headers: {
          'Content-Type': safeMime,
          'Content-Length': String(buffer.length),
          'Cache-Control': 'public, max-age=31536000, immutable',
          'X-Content-Type-Options': 'nosniff',
        },
      });
    }

    if (!isSafeMediaUrl(asset.url)) {
      return new Response('Unsafe media URL', { status: 400 });
    }
    return Response.redirect(asset.url, 302);
  } catch (err) {
    console.error('[api/media/[id] GET]', err);
    return new Response('Failed to load image', { status: 500 });
  }
};

export const DELETE: APIRoute = async ({ params, cookies }) => {
  const auth = await requireAdmin(cookies, 'media');
  if (auth instanceof Response) return auth;

  const id = Number(params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return new Response(JSON.stringify({ error: 'ID inválido' }), { status: 400 });
  }

  try {
    const db = getDb();
    const [existing] = await db
      .select({ id: mediaAssets.id, title: mediaAssets.title, storageProvider: mediaAssets.storageProvider })
      .from(mediaAssets)
      .where(eq(mediaAssets.id, id))
      .limit(1);

    if (!existing) {
      return new Response(JSON.stringify({ error: 'Imagen no encontrada' }), { status: 404 });
    }

    await db.delete(mediaAssets).where(eq(mediaAssets.id, id));
    await logAudit({
      user: auth,
      action: 'DELETE_MEDIA',
      entityType: 'media_asset',
      entityId: id,
      details: { title: existing.title },
    });

    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err) {
    console.error('[api/media/[id] DELETE]', err);
    return new Response(JSON.stringify({ error: 'No se pudo eliminar la imagen.' }), { status: 500 });
  }
};
