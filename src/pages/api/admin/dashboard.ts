import type { APIRoute } from 'astro';
import { requireAdmin } from '../../../lib/auth';
import { getAdminDashboardData, getStoreSettings } from '../../../lib/store';

export const GET: APIRoute = async ({ cookies }) => {
  const auth = await requireAdmin(cookies);
  if (auth instanceof Response) return auth;

  try {
    const [dashboard, settings] = await Promise.all([getAdminDashboardData(), getStoreSettings()]);
    return new Response(JSON.stringify({ ...dashboard, settings, user: auth }), {
      status: 200,
      headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
    });
  } catch (err) {
    console.error('[api/admin/dashboard GET]', err);
    return new Response(JSON.stringify({ error: 'Error cargando el panel administrativo.' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};
