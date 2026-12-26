import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { newIp, ORIGIN, PASSWORD, startTestApp } from './helpers.js';

let api;
before(async () => { api = await startTestApp(); });
after(() => api.stop());

const ADMIN_ROUTES = [
  ['get', '/admin/session'], ['get', '/admin/dashboard'], ['get', '/admin/preview'], ['get', '/admin/wishes'],
  ['get', '/admin/gallery'], ['get', '/admin/events'], ['get', '/admin/settings'],
  ['post', '/admin/logout'], ['post', '/admin/gallery'], ['post', '/admin/media'],
  ...['wishes', 'gallery'].flatMap((r) => [['patch', `/admin/${r}/${'a'.repeat(24)}`], ['delete', `/admin/${r}/${'a'.repeat(24)}`]]),
  ['patch', '/admin/gallery/order'], ['patch', `/admin/events/${'a'.repeat(24)}`], ['patch', '/admin/settings'],
];

test('every admin route refuses visitors who are not signed in', async () => {
  for (const [method, path] of ADMIN_ROUTES) {
    const res = await api.call(method, path);
    assert.equal(res.status, 401, `${method} ${path}`);
  }
});

test('the session cookie is HTTP-only and limited to the admin API', async () => {
  const { cookie } = await api.signIn();
  assert.match(cookie, /HttpOnly/);
  assert.match(cookie, /SameSite=Lax/);
  assert.match(cookie, /Path=\/api\/admin/);
});

test('wrong password and unknown email give the same answer', async () => {
  const wrong = await api.call('post', '/admin/login').send({ email: 'owner@example.com', password: 'nope' });
  const unknown = await api.call('post', '/admin/login').send({ email: 'nobody@example.com', password: PASSWORD });
  assert.equal(wrong.status, 401);
  assert.deepEqual(wrong.body, unknown.body);
});

test('repeated failed sign-ins are blocked', async () => {
  const ip = newIp();
  let last;
  for (let i = 0; i < 11; i += 1) last = await api.call('post', '/admin/login', { ip }).send({ email: 'x@example.com', password: 'nope' });
  assert.equal(last.status, 429);
});

test('changes need a CSRF token that belongs to the session', async () => {
  const one = await api.signIn();
  const two = await api.signIn();
  const send = (token) => api.call('patch', '/admin/settings').set('Cookie', one.cookie.split(';')[0]).set('X-CSRF-Token', token).send({ action: 'discard' });
  assert.equal((await send('')).status, 403);
  assert.equal((await send(two.csrfToken)).status, 403);
  assert.equal((await send(one.csrfToken)).status, 200);
});

test('other origins get no CORS access and cannot make changes', async () => {
  const good = await api.call('get', '/wedding');
  assert.equal(good.headers['access-control-allow-origin'], ORIGIN);
  const evil = await api.call('get', '/wedding', { origin: 'https://evil.example' });
  assert.equal(evil.headers['access-control-allow-origin'], undefined);
  const as = await api.signIn();
  assert.equal((await as('patch', '/admin/settings', { origin: 'https://evil.example' }).send({ action: 'discard' })).status, 403);
});

test('signing out ends the session on the server', async () => {
  const as = await api.signIn();
  assert.equal((await as('get', '/admin/session')).status, 200);
  await as('post', '/admin/logout');
  assert.equal((await as('get', '/admin/session')).status, 401);
});

test('editors only reach the areas they were given', async () => {
  const as = await api.signIn('editor@example.com');
  assert.equal((await as('get', '/admin/wishes')).status, 200);
  assert.equal((await as('get', '/admin/gallery')).status, 403);
  assert.equal((await as('patch', '/admin/settings').send({ action: 'publish' })).status, 403);
});

test('security headers are present', async () => {
  const res = await api.call('get', '/wedding');
  assert.ok(res.headers['content-security-policy']);
  assert.equal(res.headers['x-content-type-options'], 'nosniff');
  assert.equal(res.headers['x-powered-by'], undefined);
});
