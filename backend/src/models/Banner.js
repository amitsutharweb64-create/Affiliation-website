import { Schema, model, imageFields } from './shared.js';

const schema = new Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 90 },
    text: { type: String, maxlength: 200 },
    linkUrl: { type: String, required: true, match: [/^(\/(?!\/)|https:\/\/)/, 'Start the link with / or https://'] },
    linkLabel: { type: String, required: true, maxlength: 40 },
    image: { type: new Schema(imageFields, { _id: false }), default: undefined },
    order: { type: Number, default: 0 },
    active: { type: Boolean, default: true },
    startsAt: Date,
    endsAt: Date
  },
  { timestamps: true }
);
schema.index({ active: 1, order: 1 });
export default model('Banner', schema);
