import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { newIp, startTestApp } from './helpers.js';

let api;
before(async () => { api = await startTestApp(); });
after(() => api.stop());

const letter = { name: 'Maya', relationship: 'Friend', message: 'With all my love' };

test('a new letter appears at once and can be taken down', async () => {
  const as = await api.signIn();
  const sent = await api.call('post', '/wishes').send({ ...letter, status: 'rejected', featured: true });
  assert.equal(sent.status, 201);

  const listed = async () => (await api.call('get', '/wishes?limit=50')).body.data.find((w) => w.name === 'Maya');
  const wish = await listed();
  assert.equal(wish.featured, false, 'guests cannot feature their own letter');

  await as('patch', `/admin/wishes/${wish.id}`).send({ featured: true });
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

test('letters do not take photos', async () => {
  const sent = await api.call('post', '/wishes').send({ ...letter, name: 'Photo', photo: { url: 'https://example.com/x.jpg' } });
  assert.equal(sent.status, 201);
  const as = await api.signIn();
  const wish = (await api.call('get', '/wishes?limit=50')).body.data.find((w) => w.name === 'Photo');
  assert.equal(JSON.stringify(wish).includes('example.com'), false);
  await as('delete', `/admin/wishes/${wish.id}`);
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
