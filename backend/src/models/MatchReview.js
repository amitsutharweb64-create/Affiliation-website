import { Schema, model, ref } from './shared.js';
import { MERCHANT_IDS } from '../config/merchants.js';

/** Items too similar to an existing product to add, but not certain enough to join automatically. */
const schema = new Schema(
  {
    merchant: { type: String, enum: MERCHANT_IDS, required: true },
    merchantProductId: { type: String, required: true },
    category: ref('Category', { required: true }),
    item: { type: Schema.Types.Mixed, required: true },
    candidates: [{ _id: false, product: ref('Product'), score: Number, reasons: [String] }],
    createdAt: { type: Date, default: Date.now },
    expiresAt: { type: Date, required: true } // holds merchant content, so the 24-hour limit applies
  },
  { versionKey: false, minimize: false }
);
schema.index({ merchant: 1, merchantProductId: 1 }, { unique: true });
schema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
export default model('MatchReview', schema);
