import { Schema, model, ref } from './shared.js';
import { MERCHANT_IDS } from '../config/merchants.js';

/** Ties a store's product ID (ASIN or Flipkart ID) to one Product. IDs may be kept indefinitely. */
const schema = new Schema(
  {
    merchant: { type: String, enum: MERCHANT_IDS, required: true },
    merchantProductId: { type: String, required: true, trim: true, maxlength: 60 },
    product: ref('Product', { required() { return this.status !== 'ignored'; } }),
    status: { type: String, enum: ['active', 'unavailable', 'ignored'], default: 'active' },
    match: { method: { type: String, enum: ['ean', 'model-number', 'attributes', 'new', 'manual'] }, score: Number },
    lastSyncedAt: Date,
    nextSyncAt: { type: Date, default: Date.now },
    failCount: { type: Number, default: 0 },
    lastError: String
  },
  { timestamps: true }
);
schema.index({ merchant: 1, merchantProductId: 1 }, { unique: true });
schema.index({ product: 1, merchant: 1 });
schema.index({ merchant: 1, status: 1, nextSyncAt: 1 });
export default model('MerchantListing', schema);
