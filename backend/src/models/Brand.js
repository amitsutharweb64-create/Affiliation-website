import { Schema, model, slugField, seoFields, imageFields } from './shared.js';

const schema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 60 },
    slug: slugField,
    description: { type: String, maxlength: 600 },
    logo: { type: new Schema(imageFields, { _id: false }), default: undefined },
    active: { type: Boolean, default: true },
    seo: seoFields
  },
  { timestamps: true }
);
export default model('Brand', schema);
