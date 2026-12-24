import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { Admin } from '../models/index.js';
import { ApiError } from '../utils/http.js';

const MAX_FAILS = 5;
const LOCK_MS = 15 * 60_000;
// Compared when the email is unknown, so both cases take the same time.
const dummy = Admin.hash('not-a-real-password');

export const signToken = (admin) => jwt.sign({ sub: String(admin._id), v: admin.tokenVersion }, env.jwtSecret, { algorithm: 'HS256', expiresIn: `${env.jwtHours}h`, issuer: 'taraju' });

export async function login(email, password) {
  const wrong = new ApiError(401, 'The email or password is not correct');
  const admin = await Admin.findOne({ email, active: true }).select('+passwordHash');
  if (!admin) {
    await new Admin({ passwordHash: await dummy }).verify(password);
    throw wrong;
  }
  if (admin.lockedUntil > new Date()) throw new ApiError(429, 'Too many wrong attempts. Try again in 15 minutes');
  if (!(await admin.verify(password))) {
    admin.failedLogins += 1;
    if (admin.failedLogins >= MAX_FAILS) Object.assign(admin, { failedLogins: 0, lockedUntil: new Date(Date.now() + LOCK_MS) });
    await admin.save();
    throw wrong;
  }
  Object.assign(admin, { failedLogins: 0, lockedUntil: undefined, lastLoginAt: new Date() });
  await admin.save();
  return admin;
}

export async function adminFromToken(token) {
  try {
    const { sub, v } = jwt.verify(token, env.jwtSecret, { algorithms: ['HS256'], issuer: 'taraju' });
    const admin = await Admin.findOne({ _id: sub, active: true });
    return admin && admin.tokenVersion === v ? admin : null;
  } catch {
    return null;
  }
}

export async function changePassword(adminId, current, next) {
  const admin = await Admin.findById(adminId).select('+passwordHash');
  if (!(await admin.verify(current))) throw new ApiError(400, 'The current password is not correct');
  admin.passwordHash = await Admin.hash(next);
  admin.tokenVersion += 1;
  await admin.save();
  return admin;
}
