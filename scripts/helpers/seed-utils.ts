import 'dotenv/config';

import bcrypt from 'bcrypt';

import { connectDatabase, disconnectDatabase } from '../../src/config/database.js';
import { env } from '../../src/config/env.js';
import { createJobLogger } from '../../src/config/logger.js';
import { UserModel } from '../../src/services/auth/models/user.model.js';

const seedLogger = createJobLogger('seed');

export function getSeedAdminCredentials() {
  return {
    email: process.env.SEED_ADMIN_EMAIL?.trim() || 'admin@library.local',
    password: process.env.SEED_ADMIN_PASSWORD?.trim() || 'Admin@12345',
  };
}

export async function runSeed(seedName: string, runner: () => Promise<void>) {
  seedLogger.info({ seedName }, 'Seed started.');

  try {
    await connectDatabase();
    await runner();
    seedLogger.info({ seedName }, 'Seed completed successfully.');
  } catch (error) {
    seedLogger.error({ err: error, seedName }, 'Seed failed.');
    process.exitCode = 1;
  } finally {
    await disconnectDatabase();
  }
}

export async function upsertAdminUser() {
  const credentials = getSeedAdminCredentials();
  const passwordHash = await bcrypt.hash(credentials.password, env.BCRYPT_SALT_ROUNDS);

  const adminUser = await UserModel.findOneAndUpdate(
    {
      email: credentials.email.toLowerCase(),
    },
    {
      $set: {
        email: credentials.email.toLowerCase(),
        passwordHash,
        roles: ['ADMIN'],
        status: 'ACTIVE',
        isDeleted: false,
        deletedAt: null,
        deletedBy: null,
      },
    },
    {
      upsert: true,
      new: true,
      setDefaultsOnInsert: true,
    },
  ).exec();

  seedLogger.info(
    {
      email: credentials.email.toLowerCase(),
      userId: adminUser?._id?.toString(),
    },
    'Admin user seeded.',
  );

  return adminUser;
}
