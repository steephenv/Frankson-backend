/**
 * npm run create-admin -- --email you@example.com --name "Your name" [--role editor --permissions wishes,gallery]
 * Asks for the password. Running it again for the same email resets the password and signs out every device.
 */
import 'dotenv/config';
import { parseArgs } from 'node:util';
import { createInterface } from 'node:readline';
import { z } from 'zod';
import { loadEnv } from '../src/config/env.js';
import { connectDatabase, disconnectDatabase } from '../src/config/database.js';
import { AdminUser } from '../src/models/AdminUser.js';

function askHidden(question) {
  return new Promise((resolve) => {
    const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: process.stdin.isTTY });
    rl.question(question, (answer) => { rl.close(); process.stdout.write('\n'); resolve(answer); });
    if (process.stdin.isTTY) rl._writeToOutput = () => {}; // do not echo the password
  });
}

const { values } = parseArgs({
  options: {
    email: { type: 'string' }, name: { type: 'string', default: '' },
    role: { type: 'string', default: 'owner' }, permissions: { type: 'string', default: '' },
  },
});
const email = z.email().safeParse(values.email?.trim().toLowerCase());
if (!email.success) {
  console.error('Usage: npm run create-admin -- --email you@example.com --name "Your name"');
  process.exit(1);
}
const password = await askHidden('Password (12 to 72 characters): ');
if (password.length < 12 || Buffer.byteLength(password) > 72) {
  console.error('The password must be 12 to 72 characters long.');
  process.exit(1);
}

await connectDatabase(loadEnv().MONGODB_URI);
await AdminUser.findOneAndUpdate({ email: email.data }, {
  name: values.name,
  role: values.role,
  permissions: values.permissions.split(',').map((p) => p.trim()).filter(Boolean),
  passwordHash: await AdminUser.hashPassword(password),
  sessions: [],
}, { upsert: true, runValidators: true });
console.log(`Admin ${email.data} is ready (${values.role}).`);
await disconnectDatabase();
