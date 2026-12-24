import { Schema, model, ref } from './shared.js';

const schema = new Schema(
  {
    type: { type: String, enum: ['click', 'view'], required: true },
    product: ref('Product'),
    deal: ref('Deal'),
    merchant: String,
    placement: { type: String, maxlength: 40 },
    path: { type: String, maxlength: 200 },
    referrer: { type: String, maxlength: 120 }, // host name only
    device: { type: String, enum: ['mobile', 'tablet', 'desktop'] },
    visitor: String, // one-way hash that changes every day, no IP address is stored
    createdAt: { type: Date, default: Date.now }
  },
  { versionKey: false }
);
schema.index({ createdAt: 1 }, { expireAfterSeconds: 400 * 86_400 });
schema.index({ type: 1, createdAt: -1, merchant: 1 });
schema.index({ product: 1, type: 1, createdAt: -1 });
export default model('ClickEvent', schema);
