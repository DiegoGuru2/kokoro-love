import 'dotenv/config';
import { defineConfig } from 'drizzle-kit';

function buildDatabaseUrl(): string {
  if (process.env.DATABASE_URL) {
    return process.env.DATABASE_URL;
  }
  const host = process.env.TIDB_HOST || 'localhost';
  const port = process.env.TIDB_PORT || '4000';
  const user = encodeURIComponent(process.env.TIDB_USER || 'root');
  const password = encodeURIComponent(process.env.TIDB_PASSWORD || '');
  const database = process.env.TIDB_DATABASE || 'kokoro_love';
  return `mysql://${user}:${password}@${host}:${port}/${database}?ssl={"minVersion":"TLSv1.2","rejectUnauthorized":true}`;
}

export default defineConfig({
  schema: './src/db/schema.ts',
  out: './drizzle',
  dialect: 'mysql',
  dbCredentials: {
    url: buildDatabaseUrl(),
  },
});
