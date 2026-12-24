import { Schema, model, ref } from './shared.js';
import { MERCHANT_IDS } from '../config/merchants.js';

const schema = new Schema(
  {
    merchant: { type: String, enum: MERCHANT_IDS, required: true },
    query: { type: String, required: true, trim: true, maxlength: 120 },
    category: ref('Category', { required: true }),
    maxItems: { type: Number, default: 10, min: 1, max: 50 },
    autoPublish: { type: Boolean, default: false },
    active: { type: Boolean, default: true },
    lastRunAt: Date,
    lastResult: String
  },
  { timestamps: true }
);
export default model('ImportRule', schema);
