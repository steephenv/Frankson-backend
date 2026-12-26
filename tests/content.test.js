import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { startTestApp } from './helpers.js';

let api;
let as;
before(async () => { api = await startTestApp(); as = await api.signIn(); });
after(() => api.stop());

const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
const patch = (path, changes, action) => as('patch', path).send({ changes, action });
const publicWedding = async () => (await api.call('get', '/wedding')).body.data;

test('setting changes show in preview first, and publicly only once published', async () => {
  const couple = { partnerOne: 'Ada', partnerTwo: 'Ben' };
  assert.equal((await patch('/admin/settings', { couple })).body.data.hasDraft, true);
  assert.equal((await publicWedding()).couple.partnerOne, 'Clara');
  assert.equal((await as('get', '/admin/preview')).body.data.wedding.couple.partnerOne, 'Ada');

  await as('patch', '/admin/settings').send({ action: 'discard' });
  assert.equal((await as('get', '/admin/preview')).body.data.wedding.couple.partnerOne, 'Clara');

  await patch('/admin/settings', { couple });
  await as('patch', '/admin/settings').send({ action: 'publish' });
  const live = await publicWedding();
  assert.equal(live.couple.partnerOne, 'Ada');
  assert.equal(live.content.story.chapters.length, 5, 'untouched sections survive');
});

test('event edits follow the same draft and publish steps', async () => {
  const [event] = (await as('get', '/admin/events')).body.data;
  const live = async () => (await api.call('get', '/events')).body.data;
  await patch(`/admin/events/${event.id}`, { venueName: 'New hall' });
  assert.notEqual((await live())[0].venueName, 'New hall');
  await as('patch', `/admin/events/${event.id}`).send({ action: 'publish' });
  assert.equal((await live())[0].venueName, 'New hall');
  assert.equal((await patch(`/admin/events/${event.id}`, { endsAt: '2000-01-01T00:00:00Z' })).status, 422);
  await patch(`/admin/events/${event.id}`, { published: false }, 'publish');
  assert.equal((await live()).length, 1);
});

test('unsafe or unknown settings are refused', async () => {
  for (const changes of [
    { timezone: 'Mars/Base' }, { theme: { accent: 'red;}', particles: true, grain: true } }, { nonsense: 1 },
    { music: { enabled: true, url: 'javascript:alert(1)', title: '', credit: '' } },
  ]) assert.equal((await patch('/admin/settings', changes)).status, 422, JSON.stringify(changes));
});

test('uploaded photos stay hidden until published, can be reordered, and are deleted with their file', async () => {
  const made = await as('post', '/admin/gallery').field({ caption: 'Us', category: 'Family' }).attach('file', PNG, 'us.png');
  assert.equal(made.status, 201);
  const { id, url } = made.body.data;
  const status = async () => (await api.call('get', `/${url}`)).status;
  assert.equal(await status(), 200);
  const listed = async () => (await api.call('get', '/gallery?limit=100')).body;
  assert.equal((await listed()).data.some((i) => i.id === id), false);

  await as('patch', `/admin/gallery/${id}`).send({ published: true });
  const all = (await as('get', '/admin/gallery')).body.data.map((i) => i.id);
  await as('patch', '/admin/gallery/order').send({ ids: [id, ...all.filter((x) => x !== id)] });
  const body = await listed();
  assert.equal(body.data[0].id, id);
  assert.ok(body.meta.categories.includes('Family'));
  assert.equal((await api.call('get', '/gallery?category=Family')).body.data.length, 1);

  await as('delete', `/admin/gallery/${id}`);
  assert.equal(await status(), 404);
});

test('stored files are sent whole, in parts, and with their real type', async () => {
  const { url } = (await as('post', '/admin/media').attach('file', PNG, 'us.png')).body.data;
  const whole = await api.call('get', `/${url}`);
  assert.equal(whole.headers['content-type'], 'image/png');
  assert.deepEqual(whole.body, PNG);
  const part = await api.call('get', `/${url}`).set('Range', 'bytes=1-3');
  assert.equal(part.status, 206);
  assert.equal(part.body.toString(), 'PNG');
  assert.equal(part.headers['content-range'], `bytes 1-3/${PNG.length}`);
  assert.equal((await api.call('get', `/${url}`).set('Range', 'bytes=9999-')).status, 416);
  assert.equal((await api.call('get', `/${url}`).set('If-None-Match', whole.headers.etag)).status, 304);
});

test('a hidden site reveals nothing but names and refuses forms', async () => {
  const { publication } = await publicWedding();
  await patch('/admin/settings', { publication: { ...publication, sitePublished: false } }, 'publish');
  assert.deepEqual(Object.keys(await publicWedding()).sort(), ['couple', 'publication']);
  for (const path of ['/events', '/gallery', '/wishes']) assert.deepEqual((await api.call('get', path)).body.data, []);
  assert.equal((await api.call('post', '/wishes').send({ name: 'A', relationship: 'B', message: 'C' })).status, 403);

  await patch('/admin/settings', { publication: { ...publication, sitePublished: true } }, 'publish');
  assert.equal((await api.call('get', '/events')).body.data.length > 0, true);
});

test('errors are consistent JSON', async () => {
  const missing = await api.call('get', '/nope');
  assert.deepEqual([missing.status, missing.body.success], [404, false]);
  const broken = await api.call('post', '/wishes').set('Content-Type', 'application/json').send('{oops');
  assert.deepEqual([broken.status, broken.body.success], [400, false]);
});
