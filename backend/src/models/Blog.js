import { Schema, model, ref, slugField, seoFields, imageFields } from './shared.js';

const schema = new Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 160 },
    slug: slugField,
    type: { type: String, enum: ['guide', 'article'], default: 'guide' },
    excerpt: { type: String, required: true, maxlength: 300 },
    body: { type: String, required: true, maxlength: 100_000 }, // Markdown
    cover: { type: new Schema(imageFields, { _id: false }), default: undefined },
    category: ref('Category'),
    products: [ref('Product')],
    author: { type: String, maxlength: 80 },
    status: { type: String, enum: ['draft', 'published'], default: 'draft' },
    publishedAt: Date,
    seo: seoFields
  },
  { timestamps: true }
);
schema.index({ status: 1, publishedAt: -1 });
schema.pre('save', function stamp() {
  if (this.status === 'published' && !this.publishedAt) this.publishedAt = new Date();
});
export default model('Blog', schema);
