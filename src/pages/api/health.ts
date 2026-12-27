import type { APIRoute } from 'astro';
import { checkDatabaseHealth } from '../../lib/store';

export const GET: APIRoute = async () => {
  const health = await checkDatabaseHealth();
  return new Response(JSON.stringify(health), {
    status: health.ok ? 200 : 503,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });
};
