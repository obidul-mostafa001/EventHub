export type DatabaseProvider = 'neon' | 'cloudsql';

export interface DbPoolConfig {
  provider: DatabaseProvider;
  host: string;
  port?: number;
  database: string;
  user: string;
  password: string;
  ssl?: false | { rejectUnauthorized: true };
}

function assertRequiredVars(env: NodeJS.ProcessEnv, keys: string[], contextLabel: string): void {
  const missing = keys.filter((key) => !env[key] || env[key]!.trim() === '');
  if (missing.length > 0) {
    throw new Error(
      `Missing required ${contextLabel} environment variable(s): ${missing.join(', ')}.`,
    );
  }
}

function parsePort(rawPort: string | undefined, varName: string): number {
  const port = Number(rawPort);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`Invalid ${varName}: expected an integer port between 1 and 65535.`);
  }
  return port;
}

export function resolveDatabaseProvider(env: NodeJS.ProcessEnv = process.env): DatabaseProvider {
  const raw = env.DATABASE_PROVIDER?.trim().toLowerCase();
  if (!raw) {
    return 'cloudsql';
  }
  if (raw === 'neon' || raw === 'cloudsql') {
    return raw;
  }
  throw new Error(
    `Unsupported DATABASE_PROVIDER="${env.DATABASE_PROVIDER}". Expected "neon" or "cloudsql".`,
  );
}

export function assertIsolatedNeonTestConfig(env: NodeJS.ProcessEnv = process.env): DbPoolConfig {
  assertRequiredVars(
    env,
    [
      'NEON_TEST_HOST',
      'NEON_TEST_DB_NAME',
      'NEON_TEST_USER',
      'NEON_TEST_PASSWORD',
      'NEON_PORT',
      'NEON_SSL',
    ],
    'Neon isolated test database',
  );
  if (env.NEON_SSL !== 'true') {
    throw new Error(
      'NEON_SSL must be set to "true" when DATABASE_PROVIDER=neon to enforce TLS certificate verification.',
    );
  }

  const testHost = env.NEON_TEST_HOST!.trim();
  const testDb = env.NEON_TEST_DB_NAME!.trim();
  const testUser = env.NEON_TEST_USER!.trim();
  const prodHost = env.NEON_HOST?.trim();
  const prodMigrationHost = env.NEON_MIGRATION_HOST?.trim();
  const prodDb = env.NEON_DB_NAME?.trim();

  if (prodHost && prodDb && testHost === prodHost && testDb === prodDb) {
    throw new Error(
      'Neon test database (NEON_TEST_HOST + NEON_TEST_DB_NAME) matches production (NEON_HOST + NEON_DB_NAME). Integration tests must use a separate Neon branch or database.',
    );
  }
  if (prodMigrationHost && prodDb && testHost === prodMigrationHost && testDb === prodDb) {
    throw new Error(
      'Neon test database matches production migration target (NEON_MIGRATION_HOST + NEON_DB_NAME).',
    );
  }

  return {
    provider: 'neon',
    host: testHost,
    port: parsePort(env.NEON_PORT, 'NEON_PORT'),
    database: testDb,
    user: testUser,
    password: env.NEON_TEST_PASSWORD!,
    ssl: { rejectUnauthorized: true },
  };
}

export function resolveRuntimeDbConfig(env: NodeJS.ProcessEnv = process.env): DbPoolConfig {
  const provider = resolveDatabaseProvider(env);

  if (provider === 'neon') {
    const isTestRuntime = env.NODE_ENV === 'test' || env.VITEST === 'true';
    if (isTestRuntime) {
      return assertIsolatedNeonTestConfig(env);
    }

    assertRequiredVars(
      env,
      ['NEON_HOST', 'NEON_PORT', 'NEON_DB_NAME', 'NEON_USER', 'NEON_PASSWORD', 'NEON_SSL'],
      'Neon runtime database',
    );
    if (env.NEON_SSL !== 'true') {
      throw new Error(
        'NEON_SSL must be set to "true" when DATABASE_PROVIDER=neon to enforce TLS certificate verification.',
      );
    }

    return {
      provider: 'neon',
      host: env.NEON_HOST!.trim(),
      port: parsePort(env.NEON_PORT, 'NEON_PORT'),
      database: env.NEON_DB_NAME!.trim(),
      user: env.NEON_USER!.trim(),
      password: env.NEON_PASSWORD!,
      ssl: { rejectUnauthorized: true },
    };
  }

  assertRequiredVars(
    env,
    ['SQL_HOST', 'SQL_DB_NAME', 'SQL_USER', 'SQL_PASSWORD'],
    'Cloud SQL runtime database',
  );

  return {
    provider: 'cloudsql',
    host: env.SQL_HOST!.trim(),
    ...(env.SQL_PORT?.trim() ? { port: parsePort(env.SQL_PORT, 'SQL_PORT') } : {}),
    database: env.SQL_DB_NAME!.trim(),
    user: env.SQL_USER!.trim(),
    password: env.SQL_PASSWORD!,
    ...(env.SQL_SSL === 'true' ? { ssl: { rejectUnauthorized: true } } : {}),
  };
}

export function resolveMigrationDbConfig(env: NodeJS.ProcessEnv = process.env): DbPoolConfig {
  const provider = resolveDatabaseProvider(env);

  if (provider === 'neon') {
    assertRequiredVars(
      env,
      [
        'NEON_MIGRATION_HOST',
        'NEON_PORT',
        'NEON_DB_NAME',
        'NEON_ADMIN_USER',
        'NEON_ADMIN_PASSWORD',
        'NEON_SSL',
      ],
      'Neon migration database',
    );
    if (env.NEON_SSL !== 'true') {
      throw new Error(
        'NEON_SSL must be set to "true" when DATABASE_PROVIDER=neon to enforce TLS certificate verification.',
      );
    }

    return {
      provider: 'neon',
      host: env.NEON_MIGRATION_HOST!.trim(),
      port: parsePort(env.NEON_PORT, 'NEON_PORT'),
      database: env.NEON_DB_NAME!.trim(),
      user: env.NEON_ADMIN_USER!.trim(),
      password: env.NEON_ADMIN_PASSWORD!,
      ssl: { rejectUnauthorized: true },
    };
  }

  const host = env.SQL_MIGRATION_HOST?.trim() || env.SQL_HOST?.trim();
  if (!host) {
    throw new Error(
      'Missing required Cloud SQL migration environment variable(s): SQL_MIGRATION_HOST or SQL_HOST.',
    );
  }
  assertRequiredVars(
    env,
    ['SQL_DB_NAME', 'SQL_ADMIN_USER', 'SQL_ADMIN_PASSWORD'],
    'Cloud SQL migration database',
  );

  return {
    provider: 'cloudsql',
    host,
    ...(env.SQL_PORT?.trim() ? { port: parsePort(env.SQL_PORT, 'SQL_PORT') } : {}),
    database: env.SQL_DB_NAME!.trim(),
    user: env.SQL_ADMIN_USER!.trim(),
    password: env.SQL_ADMIN_PASSWORD!,
    ssl: env.SQL_SSL === 'true' ? { rejectUnauthorized: true } : false,
  };
}
