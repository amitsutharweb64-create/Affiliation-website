import { Schema, model, slugField, seoFields } from './shared.js';

/** Text and search settings for fixed pages (About, Privacy, Home and so on). */
const schema = new Schema(
  {
    slug: slugField,
    title: { type: String, required: true, maxlength: 120 },
    body: { type: String, default: '', maxlength: 60_000 }, // Markdown
    seo: seoFields
  },
  { timestamps: true }
);
export default model('Page', schema);
