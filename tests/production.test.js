import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { startTestApp } from './helpers.js';

let api;
before(async () => { api = await startTestApp({ NODE_ENV: 'production' }); });
after(() => api.stop());

const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');

test('production cookies are sent over HTTPS only', async () => {
  assert.match((await api.signIn()).cookie, /Secure/);
});

test('without Cloudinary, uploads are kept in the database', async () => {
  const as = await api.signIn();
  const made = await as('post', '/admin/gallery').attach('file', PNG, 'us.png');
  assert.equal(made.status, 201);
  assert.match(made.body.data.url, /^media\/[\w-]+\.png$/);
  assert.equal((await api.call('get', '/health')).status, 200);
});
