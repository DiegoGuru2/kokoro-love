import type { APIRoute } from 'astro';
import { destroyAdminSession, getSessionUser, logAudit } from '../../../lib/auth';

export const POST: APIRoute = async ({ cookies }) => {
  const user = await getSessionUser(cookies);
  if (user) {
    await logAudit({
      user,
      action: 'LOGOUT',
      entityType: 'auth',
      entityId: user.id,
    });
  }
  await destroyAdminSession(cookies);
  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
};
