import { ApiError, notFound } from '../utils/http.js';
import { clearCache } from '../utils/memoryCache.js';
import { escapeRegex, slugify, uniqueSlug } from '../utils/text.js';

/** The list, read, create, update and delete handlers shared by simple admin sections. */
export function crud(Model, { label, search = ['name'], sort = { createdAt: -1 }, populate = [], filters = [], slugFrom, prepare, guardDelete }) {
  const withRefs = (query) => populate.reduce((q, p) => q.populate(...[].concat(p)), query);
  const apply = async (doc, data) => {
    if (slugFrom) data.slug = await uniqueSlug(Model, slugify(data.slug || doc.slug || data[slugFrom]), doc._id);
    if (prepare) await prepare(data, doc);
    // A cleared optional field arrives as null and is removed from the record
    for (const [key, value] of Object.entries(data)) doc.set(key, value === null ? undefined : value);
    await doc.save();
    clearCache();
    return withRefs(Model.findById(doc._id)).lean();
  };
  return {
    async list(req, res) {
      const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
      const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 25, 1), 200);
      const filter = {};
      if (req.query.q) filter.$or = search.map((field) => ({ [field]: { $regex: escapeRegex(String(req.query.q).slice(0, 80)), $options: 'i' } }));
      for (const key of filters) if (typeof req.query[key] === 'string' && req.query[key]) filter[key] = req.query[key];
      const [items, total] = await Promise.all([withRefs(Model.find(filter).sort(sort).skip((page - 1) * limit).limit(limit)).lean(), Model.countDocuments(filter)]);
      res.json({ items, total, page, pages: Math.max(Math.ceil(total / limit), 1) });
    },
    async read(req, res) {
      const item = await withRefs(Model.findById(req.params.id)).lean();
      if (!item) throw notFound(label);
      res.json(item);
    },
    async create(req, res) {
      res.status(201).json(await apply(new Model(), req.body));
    },
    async update(req, res) {
      const doc = await Model.findById(req.params.id);
      if (!doc) throw notFound(label);
      res.json(await apply(doc, req.body));
    },
    async remove(req, res) {
      const doc = await Model.findById(req.params.id);
      if (!doc) throw notFound(label);
      const reason = guardDelete && (await guardDelete(doc));
      if (reason) throw new ApiError(409, reason);
      await doc.deleteOne();
      clearCache();
      res.status(204).end();
    }
  };
}
