import 'dotenv/config';
import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import { eq } from 'drizzle-orm';
import { db, pool } from '../db/index.ts';
import { users } from '../db/schema.ts';
import { hashPassword } from '../server/utils/crypto.ts';

function parseArg(flag: string): string | undefined {
  const idx = process.argv.indexOf(flag);
  if (idx !== -1 && process.argv[idx + 1]) {
    return process.argv[idx + 1];
  }
  const eqArg = process.argv.find((a) => a.startsWith(`${flag}=`));
  if (eqArg) {
    return eqArg.slice(flag.length + 1);
  }
  return undefined;
}

async function run() {
  const rl = readline.createInterface({ input, output });
  try {
    let fullName = parseArg('--name') || process.env.SUPERUSER_NAME;
    let email = parseArg('--email') || process.env.SUPERUSER_EMAIL;
    let password = parseArg('--password') || process.env.SUPERUSER_PASSWORD;
    const department = parseArg('--department') || 'Campus Administration';

    if (!fullName) {
      fullName = (await rl.question('Superuser Full Name (e.g. Dr. Hassan Raza): ')).trim();
    }
    if (!email) {
      email = (await rl.question('Superuser Email: ')).trim();
    }
    if (!password) {
      password = (await rl.question('Superuser Password (min 10 chars): ')).trim();
    }

    if (!fullName || fullName.length < 2) {
      throw new Error('Full name must be at least 2 characters.');
    }
    if (!email || !email.includes('@')) {
      throw new Error('A valid email address is required.');
    }
    if (!password || password.length < 10) {
      throw new Error('Superuser password must be at least 10 characters.');
    }

    const emailNormalized = email.toLowerCase();
    const existing = await db
      .select()
      .from(users)
      .where(eq(users.email, emailNormalized))
      .limit(1);

    const passwordHash = await hashPassword(password);

    if (existing.length > 0) {
      const [updated] = await db
        .update(users)
        .set({
          fullName,
          passwordHash,
          role: 'SUPERUSER',
          accountStatus: 'ACTIVE',
          emailVerified: true,
          updatedAt: new Date(),
        })
        .where(eq(users.id, existing[0].id))
        .returning({ id: users.id, email: users.email, role: users.role });

      console.log(`Updated existing account to SUPERUSER: ${updated.email} (${updated.id})`);
    } else {
      const [created] = await db
        .insert(users)
        .values({
          fullName,
          email: emailNormalized,
          passwordHash,
          mobile: '+1 (555) 010-0001',
          department,
          batch: 'Staff',
          role: 'SUPERUSER',
          accountStatus: 'ACTIVE',
          emailVerified: true,
        })
        .returning({ id: users.id, email: users.email, role: users.role });

      console.log(`Provisioned SUPERUSER account: ${created.email} (${created.id})`);
    }
  } finally {
    rl.close();
    await pool.end();
  }
}

run().catch((err) => {
  console.error('Failed to provision Superuser:', err instanceof Error ? err.message : err);
  process.exit(1);
});
