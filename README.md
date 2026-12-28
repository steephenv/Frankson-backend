# Wedding backend

REST API for the wedding website: Node.js, Express, MongoDB. It runs independently of the frontend and only shares JSON with it.

## Run it locally

Needs Node.js 20.19 or newer.

```bash
npm install
npm run dev:local
```

This needs no accounts. It starts a private MongoDB in `.local-db/`, adds sample content, and prints an admin login. The first run downloads MongoDB. Delete `.local-db/` to start again.

To use your own database instead, copy `.env.example` to `.env`, fill it in, then:

```bash
npm run seed            # sample wedding, events and photographs, only where empty (add "-- --demo" for sample letters)
npm run create-admin -- --email you@example.com --name "Your name"
npm run dev
```

| Command | Purpose |
| --- | --- |
| `npm start` | Production server |
| `npm test` | Tests, against a throwaway database |
| `npm run create-admin` | Add an admin, or reset a password and sign out every device |

For someone who should only handle part of the site, add `--role editor --permissions wishes,gallery`. Permissions: `wishes`, `gallery`, `events`, `settings`.

## Deploy

1. **MongoDB Atlas**: create a cluster and a database user limited to `readWrite` on the `wedding` database. Under Network Access, allow your host's outbound addresses. Copy the connection string and add `/wedding` before any `?`.
2. **Cloudinary**: copy the cloud name, API key and secret. Optional: left blank, uploads are kept in MongoDB and served by this API, up to 40 MB a file and 400 MB in total. Adding the keys later affects new uploads only; earlier ones keep working.
3. **Render or Railway**: on Render, choose New > Blueprint and pick this repository; `render.yaml` fills in everything except your own keys. Elsewhere, create a Node web service with build command `npm ci --omit=dev`, start command `npm start`, health check `/api/health`.
4. **Environment variables**: set everything in `.env.example`. In particular:
   - `NODE_ENV=production`
   - `TRUST_PROXY=1`, or all visitors share one rate limit
   - `JWT_SECRET`, newly generated
   - `FRONTEND_ORIGINS`, your exact site address, for example `https://www.yourweddingdomain.com`
5. **Domain**: point `api.yourweddingdomain.com` at the service.
6. From your computer, with `.env` holding the production `MONGODB_URI`, run `npm run seed` and `npm run create-admin`.

**Keep the site and API on one domain** (`www.` and `api.`). If they are on unrelated domains, such as `netlify.app` and `onrender.com`, admin sign-in needs `COOKIE_SAMESITE=none`, and Safari and some other browsers will still block it. The public site works either way.

Free hosting plans often sleep when idle. The website covers this by showing its saved copy, but new letters wait for the server to wake.

## API

Success: `{ "success": true, "data", "meta", "message" }`. Failure: `{ "success": false, "message", "errors": [{ "field", "message" }] }`.

| Public | |
| --- | --- |
| `GET /api/wedding` `GET /api/events` | Published content |
| `GET /api/gallery?page&limit&category` | Published photographs and video |
| `GET /api/wishes?page&limit&featured` | Approved letters |
| `POST /api/wishes` | JSON, or multipart with an optional `photo`. Appears on the site at once; `status` and `featured` cannot be set by guests |
| `GET /api/media/:name` | An uploaded file, when Cloudinary is not used |
| `GET /api/health` | Status |

| Admin, under `/api/admin` | |
| --- | --- |
| `POST /login` `POST /logout` `GET /session` | Session |
| `GET /dashboard` `GET /preview` | Statistics; the site with drafts applied |
| `GET /wishes` `PATCH, DELETE /wishes/:id` | Letters |
| `GET, POST /gallery` `PATCH, DELETE /gallery/:id` `PATCH /gallery/order` | Gallery |
| `POST /media` | Upload a file for use in events or settings |
| `GET /events` `PATCH /events/:id` | Events |
| `GET, PATCH /settings` | Website content |

Events and settings are changed with `{ "action": "save" | "publish" | "discard", "changes": { ... } }`. Saving keeps a private draft.

Changes made through `/api/admin` need the session cookie and an `X-CSRF-Token` header holding the token from `/login` or `/session`.
