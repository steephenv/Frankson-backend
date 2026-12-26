/**
 * Runs the API with no accounts or configuration: a private MongoDB in .local-db,
 * sample content, uploads in ./uploads, and an admin with a random password.
 */
import { randomBytes } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { MongoMemoryServer } from 'mongodb-memory-server';

const dir = new URL('../.local-db/', import.meta.url);
const secretFile = new URL('local.json', dir);
await mkdir(new URL('data/', dir), { recursive: true });
if (!existsSync(secretFile)) {
  await writeFile(secretFile, JSON.stringify({
    jwtSecret: randomBytes(48).toString('hex'), email: 'admin@example.com', password: randomBytes(12).toString('base64url'),
  }), { mode: 0o600 });
}
const local = JSON.parse(await readFile(secretFile, 'utf8'));

const mongo = await MongoMemoryServer.create({
  instance: { dbPath: new URL('data/', dir).pathname, storageEngine: 'wiredTiger', dbName: 'wedding' },
});
Object.assign(process.env, {
  NODE_ENV: 'development',
  MONGODB_URI: mongo.getUri('wedding'),
  JWT_SECRET: local.jwtSecret,
  PORT: process.env.PORT ?? '4000',
  FRONTEND_ORIGINS: process.env.FRONTEND_ORIGINS ?? 'http://localhost:3000',
});

const { connectDatabase } = await import('../src/config/database.js');
const { AdminUser } = await import('../src/models/AdminUser.js');
const { seedDatabase } = await import('./seedDatabase.js');
const { createApp } = await import('../src/app.js');

await connectDatabase(process.env.MONGODB_URI);
await seedDatabase({ demoLetters: true });
if (!await AdminUser.exists({ email: local.email })) {
  await AdminUser.create({ email: local.email, name: 'Local admin', role: 'owner', passwordHash: await AdminUser.hashPassword(local.password) });
}
const server = createApp().listen(process.env.PORT, () => {
  console.log(`
  API        http://localhost:${process.env.PORT}/api
  Admin      http://localhost:3000/admin/login.html
             ${local.email} / ${local.password}
`);
});
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => server.close(async () => { await mongo.stop({ doCleanup: false }); process.exit(0); }));
}
