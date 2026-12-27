import { drizzle, type MySql2Database } from 'drizzle-orm/mysql2';
import mysql from 'mysql2/promise';
import * as schema from './schema';

type DbInstance = MySql2Database<typeof schema>;

let poolInstance: mysql.Pool | null = null;
let dbInstance: DbInstance | null = null;

function readEnv(key: string): string | undefined {
  if (typeof process !== 'undefined' && process.env && process.env[key]) {
    return process.env[key];
  }
  try {
    const metaEnv = (import.meta as unknown as { env?: Record<string, string | undefined> }).env;
    if (metaEnv && metaEnv[key]) return metaEnv[key];
  } catch {
    // ignore outside Vite/Astro runtime
  }
  return undefined;
}

export function isDatabaseConfigured(): boolean {
  return Boolean(readEnv('DATABASE_URL') || readEnv('TIDB_HOST'));
}

export function getPool(): mysql.Pool {
  if (poolInstance) return poolInstance;

  const databaseUrl = readEnv('DATABASE_URL');
  if (databaseUrl) {
    const parsed = new URL(databaseUrl);
    poolInstance = mysql.createPool({
      host: parsed.hostname,
      port: Number(parsed.port || 4000),
      user: decodeURIComponent(parsed.username),
      password: decodeURIComponent(parsed.password),
      database: parsed.pathname.replace(/^\//, '') || 'kokoro_love',
      ssl: {
        minVersion: 'TLSv1.2',
        rejectUnauthorized: true,
      },
      waitForConnections: true,
      connectionLimit: 5,
      maxIdle: 3,
      idleTimeout: 30000,
      enableKeepAlive: true,
    });
    return poolInstance;
  }

  const host = readEnv('TIDB_HOST');
  if (!host) {
    throw new Error(
      'Base de datos TiDB no configurada. Define DATABASE_URL o TIDB_HOST/TIDB_USER/TIDB_PASSWORD/TIDB_DATABASE.'
    );
  }

  poolInstance = mysql.createPool({
    host,
    port: Number(readEnv('TIDB_PORT') || 4000),
    user: readEnv('TIDB_USER') || 'root',
    password: readEnv('TIDB_PASSWORD') || '',
    database: readEnv('TIDB_DATABASE') || 'kokoro_love',
    ssl: {
      minVersion: 'TLSv1.2',
      rejectUnauthorized: true,
    },
    waitForConnections: true,
    connectionLimit: 5,
    maxIdle: 3,
    idleTimeout: 30000,
    enableKeepAlive: true,
  });

  return poolInstance;
}

export function getDb(): DbInstance {
  if (!dbInstance) {
    dbInstance = drizzle(getPool(), { schema, mode: 'default' });
  }
  return dbInstance;
}

export { schema };
