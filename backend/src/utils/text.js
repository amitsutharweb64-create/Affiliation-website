export const slugify = (value) =>
  String(value)
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\+/g, ' plus ')
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 110);

export const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Appends -2, -3 and so on until the slug is free. */
export async function uniqueSlug(Model, text, excludeId) {
  const base = slugify(text) || 'item';
  for (let n = 1; ; n += 1) {
    const slug = n === 1 ? base : `${base}-${n}`;
    const clash = await Model.findOne({ slug }).select('_id').lean();
    if (!clash || String(clash._id) === String(excludeId)) return slug;
  }
}
