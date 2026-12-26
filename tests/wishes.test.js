import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { newIp, startTestApp } from './helpers.js';

let api;
before(async () => { api = await startTestApp(); });
after(() => api.stop());

const letter = { name: 'Maya', relationship: 'Friend', message: 'With all my love' };
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');

test('a new letter stays private until approved', async () => {
  const as = await api.signIn();
  const sent = await api.call('post', '/wishes').send({ ...letter, status: 'approved', featured: true });
  assert.equal(sent.status, 201);

  const listed = async () => (await api.call('get', '/wishes?limit=50')).body.data.find((w) => w.name === 'Maya');
  assert.equal(await listed(), undefined);

  const [wish] = (await as('get', '/admin/wishes?status=pending')).body.data;
  assert.equal(wish.status, 'pending');
  assert.equal(wish.featured, false);

  await as('patch', `/admin/wishes/${wish.id}`).send({ status: 'approved', featured: true });
  const shown = await listed();
  assert.equal(shown.featured, true);
  assert.equal(shown.status, undefined);

  await as('patch', `/admin/wishes/${wish.id}`).send({ status: 'rejected' });
  assert.equal(await listed(), undefined);
  assert.equal((await as('delete', `/admin/wishes/${wish.id}`)).status, 200);
  assert.equal((await as('delete', `/admin/wishes/${wish.id}`)).status, 404);
});

test('missing and oversized fields are reported by name', async () => {
  const res = await api.call('post', '/wishes').send({ name: ' ', message: 'x'.repeat(1001) });
  assert.equal(res.status, 422);
  assert.deepEqual(res.body.errors.map((e) => e.field).sort(), ['message', 'name', 'relationship']);
});

test('photos are accepted by content, not by name', async () => {
  const send = (buffer, name) => api.call('post', '/wishes').field(letter).attach('photo', buffer, name);
  assert.equal((await send(PNG, 'us.png')).status, 201);
  assert.equal((await send(Buffer.from('<script>alert(1)</script> padding'), 'us.png')).status, 415);
  assert.equal((await send(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>'), 'us.svg')).status, 415);
  assert.equal((await send(Buffer.concat([PNG, Buffer.alloc(9 * 1024 * 1024)]), 'big.png')).status, 413);

  const as = await api.signIn();
  const { data } = (await as('get', '/admin/wishes?status=pending&limit=100')).body;
  for (const wish of data.filter((w) => w.photoUrl)) await as('delete', `/admin/wishes/${wish.id}`);
});

test('bots that fill the hidden field are ignored', async () => {
  const as = await api.signIn();
  const count = async () => (await as('get', '/admin/wishes')).body.meta.total;
  const earlier = await count();
  assert.equal((await api.call('post', '/wishes').send({ ...letter, website: 'http://spam' })).status, 201);
  assert.equal(await count(), earlier);
});

test('letters are paged and limited per visitor', async () => {
  const page = (await api.call('get', '/wishes?limit=3&page=2')).body;
  assert.equal(page.data.length, 3);
  assert.equal(page.meta.page, 2);
  const ip = newIp();
  let last;
  for (let i = 0; i < 11; i += 1) last = await api.call('post', '/wishes', { ip }).send(letter);
  assert.equal(last.status, 429);
});
