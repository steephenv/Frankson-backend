import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';

export const ORIGIN = 'https://www.example.com';
export const PASSWORD = 'correct horse battery';
let nextIp = 1;
/** A fresh client address, so rate limits in one test do not leak into another. */
export const newIp = () => `10.0.${nextIp >> 8}.${nextIp++ & 255}`;

/** Boots the real app against a throwaway database. */
export async function startTestApp(extraEnv = {}) {
  const mongo = await MongoMemoryServer.create();
  Object.assign(process.env, {
    NODE_ENV: 'test', MONGODB_URI: mongo.getUri('test'), JWT_SECRET: 'x'.repeat(48), FRONTEND_ORIGINS: ORIGIN, TRUST_PROXY: '1', ...extraEnv,
  });
  const { connectDatabase, disconnectDatabase } = await import('../src/config/database.js');
  const { createApp } = await import('../src/app.js');
  const { seedDatabase } = await import('../scripts/seedDatabase.js');
  const { AdminUser } = await import('../src/models/AdminUser.js');
  await connectDatabase(process.env.MONGODB_URI);
  await seedDatabase({ demoLetters: true });
  const passwordHash = await AdminUser.hashPassword(PASSWORD);
  await AdminUser.create([
    { email: 'owner@example.com', role: 'owner', passwordHash },
    { email: 'editor@example.com', role: 'editor', permissions: ['wishes'], passwordHash },
  ]);
  const app = createApp();

  const call = (method, path, { ip = newIp(), origin = ORIGIN } = {}) =>
    request(app)[method](`/api${path}`).set('X-Forwarded-For', ip).set('Origin', origin);

  const signIn = async (email = 'owner@example.com') => {
    const res = await call('post', '/admin/login').send({ email, password: PASSWORD });
    const cookie = res.headers['set-cookie'][0];
    const { csrfToken } = res.body.data;
    const as = (method, path, options) => call(method, path, options).set('Cookie', cookie.split(';')[0]).set('X-CSRF-Token', csrfToken);
    return Object.assign(as, { cookie, csrfToken });
  };
  const stop = async () => { await disconnectDatabase(); await mongo.stop(); };
  return { call, signIn, stop };
}
