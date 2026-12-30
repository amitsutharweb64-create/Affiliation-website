import test from 'node:test';
import assert from 'node:assert/strict';
import { renamedFields } from '../src/utils/rename.js';

test('Renaming the site changes text, but not links, addresses or other fields', () => {
  const doc = { slug: 'about', title: 'About us', body: 'Taraju shows prices. Taraju.\n[x](https://taraju.in/Taraju) me@Taraju.in', author: 'Taraju', seo: { title: 'Taraju: compare', noindex: true } };
  assert.deepEqual(renamedFields(doc, 'Taraju', 'Trazu 360'), {
    body: 'Trazu 360 shows prices. Trazu 360.\n[x](https://taraju.in/Taraju) me@Taraju.in', author: 'Trazu 360', 'seo.title': 'Trazu 360: compare'
  });
  assert.deepEqual(renamedFields({ title: 'Trazu 360' }, 'Taraju', 'Trazu 360'), {});
});
