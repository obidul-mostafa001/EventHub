import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { resolveRuntimeDbConfig } from './config.ts';
import * as schema from './schema.ts';

declare global {
  var _postgresPool: Pool | undefined;
}

export const createPool = () => {
  if (!global._postgresPool) {
    const dbConfig = resolveRuntimeDbConfig(process.env);
    global._postgresPool = new Pool({
      host: dbConfig.host,
      ...(dbConfig.port !== undefined ? { port: dbConfig.port } : {}),
      user: dbConfig.user,
      password: dbConfig.password,
      database: dbConfig.database,
      ...(dbConfig.ssl ? { ssl: dbConfig.ssl } : {}),
      max: 10,
      connectionTimeoutMillis: 15000,
    });

    global._postgresPool.on('error', (err) => {
      console.error('Unexpected error on idle SQL pool client:', err);
    });
  }
  return global._postgresPool;
};

export const pool = createPool();
export const db = drizzle(pool, { schema });
