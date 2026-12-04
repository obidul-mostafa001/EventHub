import { describe, expect, it } from 'vitest';
import {
  assertIsolatedNeonTestConfig,
  resolveDatabaseProvider,
  resolveMigrationDbConfig,
  resolveRuntimeDbConfig,
} from '../src/db/config.ts';

describe('Multi-Provider Database Configuration (Neon vs Cloud SQL)', () => {
  const cloudSqlEnv: NodeJS.ProcessEnv = {
    SQL_HOST: '/cloudsql/project:region:instance',
    SQL_USER: 'ai_studio_app_user',
    SQL_PASSWORD: 'cloudsql-app-password',
    SQL_DB_NAME: 'cloud_sql_development_database',
    SQL_ADMIN_USER: 'postgres',
    SQL_ADMIN_PASSWORD: 'cloudsql-admin-password',
  };

  const neonEnv: NodeJS.ProcessEnv = {
    ...cloudSqlEnv,
    DATABASE_PROVIDER: 'neon',
    NEON_HOST: 'ep-prod-pooler.ap-southeast-1.aws.neon.tech',
    NEON_MIGRATION_HOST: 'ep-prod.ap-southeast-1.aws.neon.tech',
    NEON_PORT: '5432',
    NEON_DB_NAME: 'neondb',
    NEON_USER: 'neondb_owner',
    NEON_PASSWORD: 'neon-app-password',
    NEON_ADMIN_USER: 'neondb_owner',
    NEON_ADMIN_PASSWORD: 'neon-admin-password',
    NEON_SSL: 'true',
  };

  const neonTestEnv: NodeJS.ProcessEnv = {
    ...neonEnv,
    NODE_ENV: 'test',
    NEON_TEST_HOST: 'ep-test-branch-pooler.ap-southeast-1.aws.neon.tech',
    NEON_TEST_DB_NAME: 'neondb_test',
    NEON_TEST_USER: 'neondb_test_user',
    NEON_TEST_PASSWORD: 'neon-test-password',
  };

  it('uses NEON_* runtime variables exclusively and ignores injected SQL_* when DATABASE_PROVIDER=neon', () => {
    const cfg = resolveRuntimeDbConfig(neonEnv);
    expect(cfg.provider).toBe('neon');
    expect(cfg.host).toBe('ep-prod-pooler.ap-southeast-1.aws.neon.tech');
    expect(cfg.port).toBe(5432);
    expect(cfg.database).toBe('neondb');
    expect(cfg.user).toBe('neondb_owner');
    expect(cfg.password).toBe('neon-app-password');
    expect(cfg.ssl).toEqual({ rejectUnauthorized: true });
  });

  it('uses NEON_MIGRATION_HOST and NEON_ADMIN_* for Drizzle migrations when DATABASE_PROVIDER=neon', () => {
    const cfg = resolveMigrationDbConfig(neonEnv);
    expect(cfg.provider).toBe('neon');
    expect(cfg.host).toBe('ep-prod.ap-southeast-1.aws.neon.tech');
    expect(cfg.user).toBe('neondb_owner');
    expect(cfg.password).toBe('neon-admin-password');
    expect(cfg.ssl).toEqual({ rejectUnauthorized: true });
  });

  it('exclusively uses NEON_TEST_* credentials in test mode and never falls back to production NEON_*', () => {
    const cfg = resolveRuntimeDbConfig(neonTestEnv);
    expect(cfg.host).toBe('ep-test-branch-pooler.ap-southeast-1.aws.neon.tech');
    expect(cfg.database).toBe('neondb_test');
    expect(cfg.user).toBe('neondb_test_user');
    expect(cfg.password).toBe('neon-test-password');
    expect(cfg.ssl).toEqual({ rejectUnauthorized: true });

    // Missing any NEON_TEST_* var in test mode must throw, never fall back to production NEON_*
    expect(() =>
      resolveRuntimeDbConfig({
        ...neonTestEnv,
        NEON_TEST_USER: '',
      }),
    ).toThrow(/NEON_TEST_USER/);

    expect(() =>
      resolveRuntimeDbConfig({
        ...neonEnv,
        NODE_ENV: 'test',
      }),
    ).toThrow(/NEON_TEST_HOST/);
  });

  it('rejects test config that targets the same host and database as production Neon', () => {
    expect(() =>
      assertIsolatedNeonTestConfig({
        ...neonTestEnv,
        NEON_TEST_HOST: neonEnv.NEON_HOST,
        NEON_TEST_DB_NAME: neonEnv.NEON_DB_NAME,
      }),
    ).toThrow(/separate Neon branch or database/);
  });

  it('never falls back to Cloud SQL and throws a clear error when Neon variables are missing', () => {
    expect(() =>
      resolveRuntimeDbConfig({
        ...cloudSqlEnv,
        DATABASE_PROVIDER: 'neon',
        NEON_PORT: '5432',
        NEON_SSL: 'true',
      }),
    ).toThrow(/NEON_HOST/);

    expect(() =>
      resolveMigrationDbConfig({
        ...neonEnv,
        NEON_MIGRATION_HOST: '',
      }),
    ).toThrow(/NEON_MIGRATION_HOST/);
  });

  it('rejects NEON_SSL != "true" so TLS certificate verification cannot be disabled', () => {
    expect(() =>
      resolveRuntimeDbConfig({
        ...neonEnv,
        NEON_SSL: 'false',
      }),
    ).toThrow(/NEON_SSL/);
  });

  it('keeps Cloud SQL configuration functional when DATABASE_PROVIDER=cloudsql or unset', () => {
    expect(resolveDatabaseProvider(cloudSqlEnv)).toBe('cloudsql');
    expect(resolveDatabaseProvider({ DATABASE_PROVIDER: 'cloudsql' })).toBe('cloudsql');
    const runtime = resolveRuntimeDbConfig(cloudSqlEnv);
    expect(runtime.provider).toBe('cloudsql');
    expect(runtime.host).toBe('/cloudsql/project:region:instance');
    expect(runtime.database).toBe('cloud_sql_development_database');
  });

  it('rejects unknown DATABASE_PROVIDER values', () => {
    expect(() => resolveDatabaseProvider({ DATABASE_PROVIDER: 'sqlite' })).toThrow(
      /Unsupported DATABASE_PROVIDER/,
    );
  });
});
