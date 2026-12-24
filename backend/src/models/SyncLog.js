import { Schema, model } from './shared.js';

const schema = new Schema(
  {
    job: { type: String, required: true },
    merchant: String,
    trigger: { type: String, enum: ['schedule', 'manual', 'external'], default: 'schedule' },
    status: { type: String, enum: ['running', 'success', 'partial', 'failed', 'skipped'], default: 'running' },
    counts: { type: Map, of: Number, default: {} },
    message: String,
    problems: [String],
    startedAt: { type: Date, default: Date.now },
    finishedAt: Date
  },
  { versionKey: false }
);
schema.index({ startedAt: 1 }, { expireAfterSeconds: 90 * 86_400 });
schema.index({ job: 1, startedAt: -1 });
export default model('SyncLog', schema);
