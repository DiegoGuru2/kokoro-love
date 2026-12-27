import type { APIRoute } from 'astro';
import { checkDatabaseHealth } from '../../lib/store';

export const GET: APIRoute = async () => {
  const health = await checkDatabaseHealth();
  // Never expose internal database error stack/messages publicly
  const publicPayload = health.ok
    ? {
        ok: true,
        status: 'healthy',
        tables: health.tables,
        productsCount: health.productsCount,
      }
    : {
        ok: false,
        status: 'degraded',
      };

  return new Response(JSON.stringify(publicPayload), {
    status: health.ok ? 200 : 503,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });
};
