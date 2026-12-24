'use client';
import { useSyncExternalStore } from 'react';

const KEY = 'taraju:compare';
export const MAX = 4;
const EMPTY = [];
let items = null;
const listeners = new Set();

function read() {
  if (items) return items;
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    items = Array.isArray(saved) ? saved.filter((i) => i?.slug && i?.name).slice(0, MAX) : EMPTY;
  } catch {
    items = EMPTY;
  }
  return items;
}
function write(next) {
  items = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Private browsing: the list still works until the page closes
  }
  listeners.forEach((l) => l());
}
function subscribe(listener) {
  const sync = (event) => {
    if (event.key !== KEY) return;
    items = null;
    listener();
  };
  listeners.add(listener);
  window.addEventListener('storage', sync);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', sync);
  };
}

export const useCompare = () => useSyncExternalStore(subscribe, read, () => EMPTY);
export const removeFromCompare = (slug) => write(read().filter((i) => i.slug !== slug));
export const clearCompare = () => write([]);
/** Returns a message when the product cannot be added. */
export function toggleCompare({ slug, name, image, category }) {
  const now = read();
  if (now.some((i) => i.slug === slug)) return removeFromCompare(slug);
  if (now.length >= MAX) return `You can compare ${MAX} products at a time. Remove one first`;
  if (now[0]?.category && category?.slug && now[0].category !== category.slug) return `Your list holds ${now[0].category}. Clear it to compare ${category.slug}`;
  write([...now, { slug, name, image: image?.url, category: category?.slug }]);
  return undefined;
}
