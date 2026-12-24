import { Schema, model, slugField, seoFields, imageFields } from './shared.js';

const schema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 60 },
    slug: slugField,
    icon: { type: String, default: 'package' },
    description: { type: String, maxlength: 600 },
    // Which facets the catalogue filter offers, e.g. { key: 'ram', label: 'RAM' }
    filters: [{ _id: false, key: { type: String, required: true }, label: { type: String, required: true } }],
    image: { type: new Schema(imageFields, { _id: false }), default: undefined },
    order: { type: Number, default: 0 },
    active: { type: Boolean, default: true },
    seo: seoFields
  },
  { timestamps: true }
);
schema.index({ active: 1, order: 1 });
export default model('Category', schema);
