import { runSeed, upsertAdminUser } from './helpers/seed-utils.js';

void runSeed('seed-admin', async () => {
  await upsertAdminUser();
});
