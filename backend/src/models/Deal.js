import { Schema, model, ref, imageFields } from './shared.js';
import { MERCHANT_IDS } from '../config/merchants.js';

const schema = new Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 200 },
    description: { type: String, maxlength: 500 },
    merchant: { type: String, enum: MERCHANT_IDS, required: true },
    product: ref('Product'),
    url: { type: String, required: true, maxlength: 2000 },
    couponCode: { type: String, trim: true, maxlength: 40 },
    image: { type: new Schema(imageFields, { _id: false }), default: undefined },
    remoteImage: String, // link to the store's own image, API deals only
    source: { type: String, enum: ['manual', 'api'], default: 'manual' },
    externalKey: String,
    active: { type: Boolean, default: true },
    startsAt: { type: Date, default: Date.now },
    endsAt: Date,
    purgeAt: Date // API deals are deleted at this time
  },
  { timestamps: true }
);
schema.index({ active: 1, endsAt: 1, startsAt: -1 });
schema.index({ externalKey: 1 }, { unique: true, partialFilterExpression: { externalKey: { $type: 'string' } } });
schema.index({ purgeAt: 1 }, { expireAfterSeconds: 0 });
export default model('Deal', schema);
