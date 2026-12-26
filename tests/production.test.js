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

test('without Cloudinary, production refuses uploads instead of writing to a temporary disk', async () => {
  const as = await api.signIn();
  assert.equal((await as('post', '/admin/gallery').attach('file', PNG, 'us.png')).status, 503);
  assert.equal((await api.call('get', '/wedding')).body.data.features.photoUploads, false);
  assert.equal((await api.call('get', '/health')).status, 200);
});
