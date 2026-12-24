import { Schema, model, ref, slugField, seoFields, imageFields, specGroup } from './shared.js';
import Brand from './Brand.js';

/**
 * One document is one exact variant (model + RAM + storage + colour).
 * Only your own editorial data lives here. Merchant titles, images and prices
 * live in OfferData, which deletes itself after 24 hours.
 */
const schema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 200 },
    slug: slugField,
    category: ref('Category', { required: true }),
    brand: ref('Brand', { required: true }),
    status: { type: String, enum: ['draft', 'published', 'archived'], default: 'draft' },
    featured: { type: Boolean, default: false },
    summary: { type: String, maxlength: 400 },
    description: { type: String, maxlength: 20_000 },
    highlights: [{ type: String, maxlength: 200 }],
    images: [new Schema(imageFields, { _id: false })],
    specs: [new Schema(specGroup, { _id: false })],
    facets: [{ _id: false, k: { type: String, required: true }, v: { type: String, required: true } }],
    // Keys used to recognise the same variant on another store
    match: {
      modelTokens: [String],
      modelNumber: String,
      ram: String,
      storage: String,
      color: String,
      network: String,
      eans: [String]
    },
    familyKey: { type: String, index: true },
    fingerprint: String,
    // Summary of live offers. Ignored once expiresAt has passed.
    pricing: { min: Number, max: Number, gap: Number, discountPct: Number, merchants: [String], inStock: Boolean, expiresAt: Date },
    stats: { views7: { type: Number, default: 0 }, clicks7: { type: Number, default: 0 }, trend: { type: Number, default: 0 } },
    searchText: { type: String, default: '' },
    seo: seoFields,
    publishedAt: Date
  },
  { timestamps: true }
);

schema.index({ fingerprint: 1 }, { unique: true, partialFilterExpression: { fingerprint: { $type: 'string' } } });
schema.index({ status: 1, category: 1, 'stats.trend': -1 });
schema.index({ status: 1, brand: 1 });
schema.index({ status: 1, category: 1, 'pricing.min': 1 });
schema.index({ category: 1, 'facets.k': 1, 'facets.v': 1 });
schema.index({ status: 1, publishedAt: -1 });
schema.index({ 'pricing.expiresAt': 1 });

schema.pre('save', async function prepare() {
  if (this.status === 'published' && !this.publishedAt) this.publishedAt = new Date();
  if (this.isNew || this.isModified('name') || this.isModified('brand') || this.isModified('match')) {
    const brand = await Brand.findById(this.brand).select('name').lean();
    this.searchText = [brand?.name, this.name, this.match?.modelNumber].filter(Boolean).join(' ').toLowerCase();
  }
});
export default model('Product', schema);
