/** Creates indexes, categories, page text and two starter guides. Adds no products. Safe to run again. */
import * as models from '../models/index.js';
import { connectDb, disconnectDb } from '../config/db.js';
import { categories, guides, pages } from './content.js';

await connectDb();
for (const Model of Object.values(models)) await Model.syncIndexes();
for (const { slug, ...rest } of categories) await models.Category.updateOne({ slug }, { $setOnInsert: { slug, ...rest } }, { upsert: true });
for (const { slug, ...rest } of pages) await models.Page.updateOne({ slug }, { $setOnInsert: { slug, ...rest } }, { upsert: true });
for (const { slug, ...rest } of guides) await models.Blog.updateOne({ slug }, { $setOnInsert: { slug, status: 'published', publishedAt: new Date(), ...rest } }, { upsert: true });
console.log('Setup finished: indexes, categories, pages and guides are ready');
await disconnectDb();
