import { defineConfig } from 'drizzle-kit';
import * as dotenv from 'dotenv';
import { resolveMigrationDbConfig } from './config.ts';

dotenv.config();

const migrationConfig = resolveMigrationDbConfig(process.env);

export default defineConfig({
  schema: './src/db/schema.ts',
  out: './drizzle',
  dialect: 'postgresql',
  schemaFilter: ['public'],
  dbCredentials: {
    host: migrationConfig.host,
    ...(migrationConfig.port !== undefined ? { port: migrationConfig.port } : {}),
    user: migrationConfig.user,
    password: migrationConfig.password,
    database: migrationConfig.database,
    ssl: migrationConfig.ssl ?? false,
  },
  verbose: true,
});
