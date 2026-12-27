import type { APIRoute } from 'astro';
import { eq } from 'drizzle-orm';
import { getDb } from '../../db';
import { settings } from '../../db/schema';
import { getSessionUser, requireAdmin, logAudit } from '../../lib/auth';
import { getStoreSettings } from '../../lib/store';
import { DEFAULT_SETTINGS, SETTING_DEFINITIONS, type StoreSettings } from '../../lib/defaults';
import { sanitizeExternalLink, sanitizeHexColor, sanitizeMediaUrl } from '../../lib/security';

const COLOR_KEYS = new Set([
  'color_bg',
  'color_surface',
  'color_blush',
  'color_primary',
  'color_wine',
  'color_rosegold',
  'color_ink',
]);

const MEDIA_URL_KEYS = new Set(['logo_url', 'hero_image']);
const EXTERNAL_URL_KEYS = new Set(['instagram_url', 'tiktok_url']);
const NUMERIC_KEYS = new Set(['delivery_fee_standard', 'free_delivery_threshold']);

export const GET: APIRoute = async ({ cookies }) => {
  const data = await getStoreSettings();
  const admin = await getSessionUser(cookies);

  // Strip internal CDN configuration from unauthenticated public responses
  const safePayload = admin
    ? data
    : {
        ...data,
        cloudinary_cloud_name: '',
        cloudinary_upload_preset: '',
      };

  return new Response(JSON.stringify(safePayload), {
    status: 200,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });
};

export const PUT: APIRoute = async ({ request, cookies }) => {
  const auth = await requireAdmin(cookies, 'settings');
  if (auth instanceof Response) return auth;

  try {
    const body = (await request.json()) as Partial<StoreSettings>;
    const db = getDb();
    const defMap = new Map(SETTING_DEFINITIONS.map((d) => [d.key, d]));
    const updatedKeys: string[] = [];

    for (const [key, rawValue] of Object.entries(body)) {
      const def = defMap.get(key as keyof StoreSettings);
      if (!def || rawValue === undefined || rawValue === null) continue;

      let value = String(rawValue).trim().slice(0, 2000);
      const fallback = DEFAULT_SETTINGS[key as keyof StoreSettings];

      if (COLOR_KEYS.has(key)) {
        value = sanitizeHexColor(value, fallback);
      } else if (MEDIA_URL_KEYS.has(key)) {
        value = sanitizeMediaUrl(value, fallback);
      } else if (EXTERNAL_URL_KEYS.has(key)) {
        value = value ? sanitizeExternalLink(value) : '';
      } else if (NUMERIC_KEYS.has(key)) {
        const num = Number(value);
        value = Number.isFinite(num) && num >= 0 && num <= 10000 ? num.toFixed(2) : fallback;
      } else if (key === 'promo_bar_active') {
        value = value === 'true' ? 'true' : 'false';
      } else if (key === 'whatsapp_number') {
        value = value === '#' ? '#' : value.replace(/[^\d+]/g, '').slice(0, 20) || '#';
      }

      const existing = await db.select().from(settings).where(eq(settings.key, key)).limit(1);
      if (existing.length > 0) {
        await db.update(settings).set({ value }).where(eq(settings.key, key));
      } else {
        await db.insert(settings).values({
          key,
          value,
          group: def.group,
          label: def.label,
        });
      }
      updatedKeys.push(key);
    }

    await logAudit({
      user: auth,
      action: 'UPDATE_SETTINGS',
      entityType: 'settings',
      entityId: 'cms',
      details: { updatedKeys },
    });

    const fresh = await getStoreSettings();
    return new Response(JSON.stringify({ ok: true, settings: fresh }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err) {
    console.error('[api/settings PUT]', err);
    return new Response(JSON.stringify({ error: 'No se pudo actualizar la configuración.' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};
