import 'dotenv/config';
import { loadEnv } from '../src/config/env.js';
import { connectDatabase, disconnectDatabase } from '../src/config/database.js';
import { seedDatabase } from './seedDatabase.js';

await connectDatabase(loadEnv().MONGODB_URI);
const added = await seedDatabase({ demoLetters: process.argv.includes('--demo') });
console.log(added.length ? `Added ${added.join(', ')}.` : 'Nothing to do: the database already has content.');
await disconnectDatabase();
