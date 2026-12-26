import 'dotenv/config';
import { loadEnv } from './src/config/env.js';
import { connectDatabase, disconnectDatabase } from './src/config/database.js';
import { createApp } from './src/app.js';

const env = loadEnv();
await connectDatabase(env.MONGODB_URI);

const server = createApp().listen(env.PORT, () => {
  console.log(`Wedding API listening on port ${env.PORT} (${env.NODE_ENV})`);
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10_000).unref();
  });
}
