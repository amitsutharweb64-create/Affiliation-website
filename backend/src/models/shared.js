import mongoose from 'mongoose';

export const { Schema } = mongoose;
export const ref = (model, extra = {}) => ({ type: Schema.Types.ObjectId, ref: model, ...extra });
export const slugField = { type: String, required: true, unique: true, trim: true, lowercase: true, match: /^[a-z0-9]+(?:-[a-z0-9]+)*$/, maxlength: 120 };
export const seoFields = {
  title: { type: String, trim: true, maxlength: 70 },
  description: { type: String, trim: true, maxlength: 170 },
  noindex: { type: Boolean, default: false }
};
export const imageFields = {
  url: { type: String, required: true },
  publicId: String,
  alt: { type: String, trim: true, maxlength: 160 },
  licence: { type: String, enum: ['owned', 'licensed'], default: 'owned' }
};
export const specGroup = {
  group: { type: String, required: true, trim: true, maxlength: 80 },
  items: [{ _id: false, label: { type: String, required: true, maxlength: 120 }, value: { type: String, required: true, maxlength: 600 } }]
};
export const model = (name, schema) => mongoose.models[name] ?? mongoose.model(name, schema);
