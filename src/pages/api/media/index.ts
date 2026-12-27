import type { APIRoute } from 'astro';
import { eq } from 'drizzle-orm';
import { getDb } from '../../../db';
import { mediaAssets } from '../../../db/schema';
import { requireAdmin, logAudit } from '../../../lib/auth';
import { isSafeMediaUrl, verifyImageMagicBytes } from '../../../lib/security';
import { getMediaAssets, getStoreSettings } from '../../../lib/store';
import { createMediaSchema } from '../../../lib/validations';

export const GET: APIRoute = async ({ cookies }) => {
  const auth = await requireAdmin(cookies, 'media');
  if (auth instanceof Response) return auth;

  const list = await getMediaAssets();
  return new Response(JSON.stringify(list), {
    status: 200,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });
};

export const POST: APIRoute = async ({ request, cookies }) => {
  const auth = await requireAdmin(cookies, 'media');
  if (auth instanceof Response) return auth;

  try {
    const body = await request.json();
    const parsed = createMediaSchema.safeParse(body);
    if (!parsed.success) {
      return new Response(
        JSON.stringify({ error: parsed.error.issues[0]?.message || 'Datos de imagen inválidos' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const d = parsed.data;
    const db = getDb();

    // Case 1: External URL directly registered (e.g. Cloudinary or web URL)
    if (d.externalUrl && !d.dataBase64) {
      if (!isSafeMediaUrl(d.externalUrl)) {
        return new Response(JSON.stringify({ error: 'Solo se permiten URLs https:// válidas.' }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      const provider = d.externalUrl.includes('cloudinary.com') ? 'cloudinary' : 'external';
      const res = await db.insert(mediaAssets).values({
        title: d.title,
        folder: d.folder,
        storageProvider: provider,
        url: d.externalUrl,
        mimeType: d.mimeType || 'image/jpeg',
        fileSize: 0,
        width: d.width ?? null,
        height: d.height ?? null,
        altText: d.altText || d.title,
        uploadedByUserId: auth.id,
      });
      const insertedId = Number(res[0]?.insertId || 0);

      await logAudit({
        user: auth,
        action: 'ADD_MEDIA_URL',
        entityType: 'media_asset',
        entityId: insertedId,
        details: { title: d.title, folder: d.folder, provider },
      });

      return new Response(
        JSON.stringify({
          ok: true,
          asset: {
            id: insertedId,
            title: d.title,
            folder: d.folder,
            storageProvider: provider,
            url: d.externalUrl,
          },
        }),
        { status: 201, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Case 2: Uploaded file (data URL / base64)
    if (!d.dataBase64) {
      return new Response(JSON.stringify({ error: 'Adjunta una imagen o ingresa una URL.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // Parse data URL or raw base64
    let mimeType = d.mimeType || 'image/jpeg';
    let pureBase64 = d.dataBase64;
    const match = d.dataBase64.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
    if (match) {
      mimeType = match[1];
      pureBase64 = match[2];
    }

    const allowedMimes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (!allowedMimes.includes(mimeType)) {
      return new Response(JSON.stringify({ error: 'Formato no permitido. Usa JPG, PNG o WebP.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const approxBytes = Math.floor((pureBase64.length * 3) / 4);
    if (approxBytes > 3_500_000) {
      return new Response(JSON.stringify({ error: 'La imagen supera el límite de 3.5 MB después de optimizar.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // Verify genuine binary image header (blocks spoofed HTML/JS/SVG payloads!)
    const decodedBuf = Buffer.from(pureBase64, 'base64');
    if (!verifyImageMagicBytes(decodedBuf, mimeType)) {
      return new Response(
        JSON.stringify({ error: 'El archivo no coincide con una imagen válida (JPG, PNG, WebP o GIF).' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Check if Cloudinary unsigned preset is configured in Settings or Env
    const storeSettings = await getStoreSettings();
    const cloudName = storeSettings.cloudinary_cloud_name?.trim() || process.env.CLOUDINARY_CLOUD_NAME?.trim();
    const uploadPreset =
      storeSettings.cloudinary_upload_preset?.trim() || process.env.CLOUDINARY_UPLOAD_PRESET?.trim();

    if (cloudName && uploadPreset) {
      try {
        const fd = new FormData();
        fd.append('file', `data:${mimeType};base64,${pureBase64}`);
        fd.append('upload_preset', uploadPreset);
        fd.append('folder', `kokoro-love/${d.folder}`);
        const cloudRes = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
          method: 'POST',
          body: fd,
        });
        if (cloudRes.ok) {
          const cloudData = (await cloudRes.json()) as {
            secure_url: string;
            bytes?: number;
            width?: number;
            height?: number;
          };
          const res = await db.insert(mediaAssets).values({
            title: d.title,
            folder: d.folder,
            storageProvider: 'cloudinary',
            url: cloudData.secure_url,
            mimeType,
            fileSize: cloudData.bytes || approxBytes,
            width: cloudData.width ?? d.width ?? null,
            height: cloudData.height ?? d.height ?? null,
            altText: d.altText || d.title,
            uploadedByUserId: auth.id,
          });
          const insertedId = Number(res[0]?.insertId || 0);
          await logAudit({
            user: auth,
            action: 'UPLOAD_MEDIA_CLOUDINARY',
            entityType: 'media_asset',
            entityId: insertedId,
            details: { title: d.title, folder: d.folder },
          });
          return new Response(
            JSON.stringify({
              ok: true,
              asset: {
                id: insertedId,
                title: d.title,
                folder: d.folder,
                storageProvider: 'cloudinary',
                url: cloudData.secure_url,
              },
            }),
            { status: 201, headers: { 'Content-Type': 'application/json' } }
          );
        }
      } catch (cloudErr) {
        console.warn('[media] Cloudinary fallback to TiDB vault:', cloudErr);
      }
    }

    // Store cleanly inside TiDB Media Vault and expose via /api/media/<id>
    const res = await db.insert(mediaAssets).values({
      title: d.title,
      folder: d.folder,
      storageProvider: 'tidb',
      url: '/api/media/pending',
      mimeType,
      fileSize: approxBytes,
      width: d.width ?? null,
      height: d.height ?? null,
      dataBase64: pureBase64,
      altText: d.altText || d.title,
      uploadedByUserId: auth.id,
    });
    const insertedId = Number(res[0]?.insertId || 0);
    const finalUrl = `/api/media/${insertedId}`;

    await db.update(mediaAssets).set({ url: finalUrl }).where(eq(mediaAssets.id, insertedId));

    await logAudit({
      user: auth,
      action: 'UPLOAD_MEDIA_TIDB',
      entityType: 'media_asset',
      entityId: insertedId,
      details: { title: d.title, folder: d.folder, sizeBytes: approxBytes },
    });

    return new Response(
      JSON.stringify({
        ok: true,
        asset: {
          id: insertedId,
          title: d.title,
          folder: d.folder,
          storageProvider: 'tidb',
          url: finalUrl,
          mimeType,
          fileSize: approxBytes,
        },
      }),
      { status: 201, headers: { 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    console.error('[api/media POST]', err);
    return new Response(JSON.stringify({ error: 'No se pudo guardar la imagen en el almacén.' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};
