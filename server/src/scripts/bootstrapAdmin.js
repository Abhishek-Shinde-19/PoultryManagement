import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { fileURLToPath } from 'node:url';
import User from '../models/User.js';

dotenv.config({ path: fileURLToPath(new URL('../../../.env', import.meta.url)) });

async function run() {
  const { MONGODB_URI, BOOTSTRAP_ADMIN_NAME, BOOTSTRAP_ADMIN_EMAIL, BOOTSTRAP_ADMIN_PASSWORD } = process.env;
  if (!MONGODB_URI || !BOOTSTRAP_ADMIN_NAME || !BOOTSTRAP_ADMIN_EMAIL || !BOOTSTRAP_ADMIN_PASSWORD || BOOTSTRAP_ADMIN_PASSWORD.length < 16) {
    throw new Error('Set MongoDB and one-time admin name, email, and password (at least 16 characters) in environment variables.');
  }
  await mongoose.connect(MONGODB_URI);
  if (await User.exists({ role: 'super_admin' })) throw new Error('A super admin already exists; refusing to bootstrap another one.');
  const user = await User.create({ name: BOOTSTRAP_ADMIN_NAME, email: BOOTSTRAP_ADMIN_EMAIL.toLowerCase(), passwordHash: await bcrypt.hash(BOOTSTRAP_ADMIN_PASSWORD, 12), role: 'super_admin' });
  console.info(`Created initial super admin account for ${user.email}. Remove the bootstrap environment variables now.`);
}

run().catch(error => { console.error(`Admin bootstrap failed: ${error.message}`); process.exitCode = 1; }).finally(() => mongoose.disconnect());
