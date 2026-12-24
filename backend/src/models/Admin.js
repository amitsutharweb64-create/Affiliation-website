import bcrypt from 'bcryptjs';
import { Schema, model } from './shared.js';

const schema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    active: { type: Boolean, default: true },
    // Raised on password change and sign-out so older tokens stop working
    tokenVersion: { type: Number, default: 0 },
    failedLogins: { type: Number, default: 0 },
    lockedUntil: Date,
    lastLoginAt: Date
  },
  { timestamps: true }
);
schema.statics.hash = (password) => bcrypt.hash(password, 12);
schema.methods.verify = function verify(password) {
  return bcrypt.compare(password, this.passwordHash);
};
export default model('Admin', schema);
