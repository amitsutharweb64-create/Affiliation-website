import { Schema, model } from './shared.js';

const schema = new Schema({
  name: { type: String, required: true, maxlength: 80 },
  email: { type: String, required: true, maxlength: 160 },
  subject: { type: String, required: true, maxlength: 120 },
  message: { type: String, required: true, maxlength: 4000 },
  read: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now }
});
schema.index({ createdAt: 1 }, { expireAfterSeconds: 365 * 86_400 });
export default model('ContactMessage', schema);
