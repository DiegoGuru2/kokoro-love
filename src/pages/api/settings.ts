import type { APIRoute } from 'astro';
import { eq } from 'drizzle-orm';
import { getDb } from '../../db';
import { settings } from '../../db/schema';
import { requireAdmin, logAudit } from '../../lib/auth';
import { getStoreSettings } from '../../lib/store';
import { SETTING_DEFINITIONS, type StoreSettings } from '../../lib/defaults';

export const GET: APIRoute = async () => {
  const data = await getStoreSettings();
  return new Response(JSON.stringify(data), {
    status: 200,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });
};

export const PUT: APIRoute = async ({ request, cookies }) => {
  const auth = await requireAdmin(cookies);
  if (auth instanceof Response) return auth;

  try {
    const body = (await request.json()) as Partial<StoreSettings>;
    const db = getDb();
    const defMap = new Map(SETTING_DEFINITIONS.map((d) => [d.key, d]));
    const updatedKeys: string[] = [];

    for (const [key, rawValue] of Object.entries(body)) {
      const def = defMap.get(key as keyof StoreSettings);
      if (!def || rawValue === undefined || rawValue === null) continue;
      const value = String(rawValue);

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
