import { Schema, model } from './shared.js';

/** Stops the same job running twice at once. A crashed job's lock clears itself. */
const schema = new Schema({ _id: String, until: { type: Date, required: true } }, { versionKey: false });
schema.index({ until: 1 }, { expireAfterSeconds: 0 });
export default model('JobLock', schema);
