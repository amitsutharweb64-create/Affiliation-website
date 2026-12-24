import { Schema, model, ref } from './shared.js';
import { MERCHANT_IDS } from '../config/merchants.js';

/**
 * The permitted offer data: what a store returned, with the time it was fetched.
 * MongoDB removes each record at expiresAt (24 hours at most). Image fields hold
 * links to the store's own servers, never copies.
 */
const schema = new Schema(
  {
    listing: ref('MerchantListing', { required: true, unique: true }),
    product: ref('Product', { required: true, index: true }),
    merchant: { type: String, enum: MERCHANT_IDS, required: true },
    title: String,
    url: String,
    images: [{ _id: false, url: String, width: Number, height: Number }],
    features: [String],
    specs: [{ _id: false, group: String, items: [{ _id: false, label: String, value: String }] }],
    price: { type: Number, min: 0 },
    mrp: { type: Number, min: 0 },
    currency: { type: String, default: 'INR' },
    inStock: { type: Boolean, default: false },
    seller: String,
    offers: [String],
    deal: { type: { _id: false, label: String, startsAt: Date, endsAt: Date }, default: undefined },
    fetchedAt: { type: Date, required: true },
    expiresAt: { type: Date, required: true }
  },
  { timestamps: false }
);
schema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
export default model('OfferData', schema);
