import { Schema, model, ref } from './shared.js';
import { MERCHANT_IDS, isMerchantUrl } from '../config/merchants.js';

const schema = new Schema(
  {
    product: ref('Product', { required: true, index: true }),
    merchant: { type: String, enum: MERCHANT_IDS, required: true },
    listing: ref('MerchantListing'),
    url: {
      type: String,
      required: true,
      maxlength: 2000,
      validate: { validator(v) { return isMerchantUrl(this.merchant ?? this.get?.('merchant'), v); }, message: 'The link must be an https address on the selected store' }
    },
    source: { type: String, enum: ['api', 'manual'], default: 'manual' },
    note: { type: String, maxlength: 200 },
    active: { type: Boolean, default: true }
  },
  { timestamps: true }
);
schema.index({ product: 1, merchant: 1, source: 1 });
schema.index({ listing: 1 }, { unique: true, partialFilterExpression: { listing: { $type: 'objectId' } } });
export default model('AffiliateLink', schema);
