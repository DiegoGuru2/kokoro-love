import type { APIRoute } from 'astro';
import { desc } from 'drizzle-orm';
import { getDb } from '../../../db';
import { customers } from '../../../db/schema';
import { requireAdmin } from '../../../lib/auth';

export const GET: APIRoute = async ({ cookies }) => {
  const auth = await requireAdmin(cookies, 'customers');
  if (auth instanceof Response) return auth;

  try {
    const db = getDb();
    const list = await db.select().from(customers).orderBy(desc(customers.totalSpent));
    return new Response(
      JSON.stringify(
        list.map((c) => ({
          ...c,
          totalSpent: Number(c.totalSpent),
          createdAt: c.createdAt.toISOString(),
        }))
      ),
      { status: 200, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } }
    );
  } catch (err) {
    console.error('[api/customers GET]', err);
    return new Response(JSON.stringify({ error: 'Error cargando clientes.' }), { status: 500 });
  }
};
