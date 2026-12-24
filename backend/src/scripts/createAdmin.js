/** Creates the first admin, or resets the password of an existing one. Run: npm run create-admin */
import { connectDb, disconnectDb } from '../config/db.js';
import { Admin } from '../models/index.js';

const { ADMIN_NAME: name, ADMIN_EMAIL: email, ADMIN_PASSWORD: password } = process.env;
if (!name || !/^\S+@\S+\.\S+$/.test(email ?? '') || (password ?? '').length < 12) {
  console.error('Set ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD (12 characters or more) in backend/.env first');
  process.exit(1);
}
await connectDb();
await Admin.updateOne(
  { email: email.toLowerCase() },
  { $set: { name, passwordHash: await Admin.hash(password), active: true, failedLogins: 0 }, $unset: { lockedUntil: 1 }, $inc: { tokenVersion: 1 } },
  { upsert: true }
);
console.log(`Admin ready: ${email}\nNow delete ADMIN_PASSWORD from .env`);
await disconnectDb();
