import { escapeRegex } from './text.js';

/** Returns only the text fields that contain the old name, ready for $set. Links and slugs are not read. */
export function renamedFields(doc, from, to) {
  const word = new RegExp(`(?<![\\w/.@-])${escapeRegex(from)}(?![\\w-]|\\.\\w)`, 'g');
  const fields = { title: doc.title, body: doc.body, excerpt: doc.excerpt, author: doc.author, 'seo.title': doc.seo?.title, 'seo.description': doc.seo?.description };
  return Object.fromEntries(
    Object.entries(fields)
      .filter(([, value]) => typeof value === 'string')
      .map(([key, value]) => [key, value, value.replace(word, () => to)])
      .filter(([, before, after]) => before !== after)
      .map(([key, , after]) => [key, after])
  );
}
