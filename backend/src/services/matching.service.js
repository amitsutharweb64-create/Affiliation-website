/**
 * Decides whether two store listings are the same product variant.
 * A wrong join shows the wrong price, so any contradiction rejects the pair and
 * anything uncertain goes to a person.
 */
export const AUTO_MATCH = 0.95;
export const REVIEW_MATCH = 0.7;

const BRAND_ALIASES = { mi: 'xiaomi', redmi: 'xiaomi', 'hewlett packard': 'hp', 'apple computer': 'apple', 'samsung electronics': 'samsung', 'one plus': 'oneplus', 'asus tek': 'asus' };
const BRAND_NAMES = { hp: 'HP', oneplus: 'OnePlus', iqoo: 'iQOO', msi: 'MSI', lg: 'LG', tcl: 'TCL', realme: 'realme', vivo: 'vivo', oppo: 'OPPO', poco: 'POCO', asus: 'ASUS', cmf: 'CMF' };
const NOISE = new Set('5g 4g lte volte smartphone smart phone mobile phones unlocked dual sim esim ai new the and with for laptop notebook thin light gaming business backlit keyboard windows win home office student ms india edition gb tb ram rom ssd storage'.split(' '));
const COLOR_WORDS = 'black white blue green red grey silver gold purple violet pink yellow orange titanium graphite midnight starlight cream beige brown bronze copper lavender mint teal cyan navy ivory ultramarine onyx cobalt marble lime coral sand natural desert space sky jade emerald'.split(' ');
const ACCESSORY = {
  mobiles: /\b(case|cover|protector|tempered|charger|cable|adapter|holder|stand|earphones?|earbuds?|power ?bank|skin|pouch|back glass|replacement|lens guard|smart ?watch)\b/i,
  laptops: /\b(bag|sleeve|stand|cooling|cooler|skin|adapter|charger|keyboard cover|screen guard|protector|battery for|replacement|backpack|docking|table|mouse ?pad|hub)\b/i
};

const clean = (value) => String(value ?? '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\bgray\b/g, 'grey').replace(/\+/g, ' plus ').replace(/[^a-z0-9.\s-]+/g, ' ').replace(/\s+/g, ' ').trim();
const cap = (word) => (/^\d/.test(word) || /^[a-z]\d/i.test(word) ? word.toUpperCase() : word.charAt(0).toUpperCase() + word.slice(1));

export function brandKey(value) {
  const key = clean(value).replace(/\b(visit the|store|brand|india|pvt|ltd|inc)\b/g, ' ').replace(/\s+/g, ' ').trim();
  return BRAND_ALIASES[key] ?? key;
}
export const brandLabel = (key) => BRAND_NAMES[key] ?? key.split(' ').map(cap).join(' ');

function capacity(amount, unit) {
  const value = Number(amount);
  return unit.toUpperCase() === 'TB' ? `${value} TB` : value >= 1024 && value % 1024 === 0 ? `${value / 1024} TB` : `${value} GB`;
}
const inGb = (text) => (text ? Number.parseFloat(text) * (text.endsWith('TB') ? 1024 : 1) : 0);

function memory(item) {
  const title = item.title.replace(/\bG\.?B\b/gi, 'GB');
  const first = (source, ...patterns) => {
    for (const pattern of patterns) {
      const hit = String(source ?? '').match(pattern);
      if (hit) return capacity(hit[1], hit[2] ?? 'GB');
    }
    return undefined;
  };
  let ram = first(item.ram, /(\d+)\s*(GB)/i) ?? first(title, /(\d+)\s*(GB)\s*(?:LP)?(?:DDR\dX?\s*)?(?:Unified\s+)?(?:RAM|Memory)/i, /\bRAM\s*[:-]?\s*(\d+)\s*(GB)/i, /(\d+)\s*(GB)\s*(?:LP)?DDR/i);
  let storage = first(item.storage, /(\d+(?:\.\d+)?)\s*(GB|TB)/i) ?? first(title, /(\d+)\s*(GB|TB)\s*(?:NVMe\s*|PCIe\s*|M\.2\s*)*(?:SSD|ROM|Storage|HDD|EMMC|UFS)/i);
  const pair = title.match(/\b(\d{1,2})\s*(?:GB)?\s*[/+|]\s*(\d{3,4}|1|2)\s*(GB|TB)\b/i);
  if (pair) {
    ram ??= capacity(pair[1], 'GB');
    storage ??= capacity(pair[2], pair[3]);
  }
  const sizes = [...title.matchAll(/(\d+)\s*(GB|TB)\b/gi)].map((m) => capacity(m[1], m[2]));
  storage ??= sizes.filter((s) => s !== ram && inGb(s) >= 32).sort((a, b) => inGb(b) - inGb(a))[0];
  ram ??= sizes.find((s) => s !== storage && inGb(s) <= 24);
  return { ram, storage };
}

function colorOf(item) {
  const fromTitle = () =>
    [...item.title.matchAll(/(?:[(,|]|\s[-–]\s)\s*([^(),|]+)/g)].map((m) => m[1].trim()).find((part) => part.split(/\s+/).length <= 4 && clean(part).split(' ').some((w) => COLOR_WORDS.includes(w)));
  const value = clean(item.color || fromTitle());
  return value && !/\d/.test(value) ? value : undefined;
}

function modelNumberOf(item, category) {
  const tidy = (v) => String(v ?? '').toUpperCase().replace(/[\s/_]+/g, '-').replace(/^-|-$/g, '');
  const ok = (v) => v.length >= 5 && /[A-Z]/.test(v) && /\d/.test(v);
  if (ok(tidy(item.modelNumber))) return tidy(item.modelNumber);
  if (category !== 'laptops') return undefined;
  const hit = (item.title.match(/\b[A-Za-z0-9]+(?:-[A-Za-z0-9]+)+\b/g) ?? []).map(tidy).find((v) => ok(v) && v.length >= 8 && !/^(CORE|RYZEN|INTEL|RTX|GTX|DDR|WIN|I\d-\d+)/.test(v));
  return hit;
}

function processorOf(title) {
  const t = clean(title);
  const intel = t.match(/\bcore (?:ultra )?i?-?[3579]\b(?:[ -]?\d{3,5}[a-z]{0,2})?/);
  const amd = t.match(/\bryzen (?:ai )?[3579]\b(?:[ -]?\d{3,4}[a-z]{0,2})?/);
  const apple = t.match(/\bm[1-6](?: (?:pro|max|ultra))?\b/);
  return (intel ?? amd ?? (t.includes('apple') || t.includes('macbook') ? apple : null))?.[0].replace(/-/g, ' ');
}

/** Turns a store title into the facts that identify a variant. */
export function identify(item, category) {
  const title = item.title ?? '';
  const first = clean(title).split(' ')[0] ?? '';
  const brand = brandKey(item.brand || first);
  const { ram, storage } = memory(item);
  const color = colorOf(item);

  // The model name comes before the first bracket, comma, bar or "with".
  let head = title
    .replace(/\((\d[a-z]?)\)/gi, ' $1 ') // Nothing Phone (2a)
    .split(/[([|,;]|\s[-–]\s|\bwith\b/i)[0]
    .replace(/\d+(\.\d+)?\s*(GB|TB)\b(\s*(RAM|ROM|SSD|Storage))?/gi, ' ');
  if (category === 'laptops') head = head.replace(/\b(\d{1,2}(st|nd|rd|th)\s+gen|intel|amd|core|ryzen|snapdragon|celeron|pentium|athlon)\b.*$/i, '');
  const colorWords = new Set((color ?? '').split(' ').filter((w) => COLOR_WORDS.includes(w)));
  // "Redmi" stays in the model name so a Redmi Note never equals a Xiaomi Note.
  const brandWords = new Set([...brand.split(' '), ...clean(item.brand).split(' ')].filter((w) => w !== 'redmi'));
  const isNoise = (w) => NOISE.has(w) && !(brand === 'nothing' && w === 'phone');
  const model = head
    .split(/\s+/)
    .filter((w, i) => !(i < 2 && brandWords.has(clean(w))))
    .filter((w) => clean(w) && !isNoise(clean(w)) && !colorWords.has(clean(w)));
  const modelTokens = [...new Set(model.flatMap((w) => clean(w).split(' ')).filter(Boolean))];
  const network = /\b5g\b/i.test(title) ? '5G' : undefined;
  const processor = category === 'laptops' ? processorOf(title) : undefined;
  const modelNumber = modelNumberOf(item, category);

  const label = brandLabel(brand);
  const modelLabel = model.join(' ').replace(/[^\w)+]+$/, '');
  const variant = [ram && `${ram} RAM`, storage, color && color.split(' ').map(cap).join(' ')].filter(Boolean).join(', ');
  const familyKey = modelTokens.length ? `${category}|${brand}|${[...modelTokens].sort().join(' ')}` : undefined;
  const fingerprint =
    category === 'mobiles' ? (modelTokens.length && storage && color ? `${familyKey}|${ram ?? '?'}|${storage}|${color}` : undefined) : modelNumber ? `${category}|${brand}|${modelNumber}` : undefined;

  return {
    category, brand, brandLabel: label, modelTokens, modelNumber, ram, storage, color, network, processor,
    eans: (item.eans ?? []).map(String), familyKey, fingerprint,
    name: `${label} ${modelLabel}${variant ? ` (${variant})` : ''}`.replace(/\s+/g, ' ').trim(),
    facets: [
      ram && { k: 'ram', v: ram },
      storage && { k: 'storage', v: storage },
      network && { k: 'network', v: network },
      processor && { k: 'processor', v: processor.split(' ').slice(0, processor.startsWith('core ultra') || processor.startsWith('ryzen ai') ? 3 : 2).map(cap).join(' ').replace(/\bI(?=[3579]\b)/, 'i') },
      color && { k: 'color', v: COLOR_WORDS.filter((c) => color.split(' ').includes(c)).map(cap)[0] ?? color.split(' ').map(cap).join(' ') }
    ].filter(Boolean)
  };
}

/** Returns a reason when an item must not be imported, otherwise nothing. */
export function rejectReason(item, id) {
  if (!item.merchantProductId || !item.title) return 'The store returned no ID or title';
  if (!/^new$/i.test(item.condition ?? 'New') || /\b(renewed|refurbished|pre-?owned)\b/i.test(item.title)) return 'Not a new product';
  if (ACCESSORY[id.category]?.test(item.title.split(/[|(]/)[0])) return 'Looks like an accessory';
  if (!id.brand || !id.modelTokens.length) return 'The brand or model could not be read';
  if (id.category === 'mobiles' && !id.storage) return 'The storage size is missing, so the variant is unknown';
  return undefined;
}

const words = (value) => new Set((value ?? '').split(' ').filter(Boolean));
const subset = (a, b) => [...a].every((w) => b.has(w));

export function scoreMatch(a, b) {
  const no = (reason) => ({ score: 0, method: 'attributes', reasons: [reason] });
  if (a.brand && b.brand && a.brand !== b.brand) return no('Different brand');
  if (a.eans?.some((ean) => b.eans?.includes(ean))) return { score: 1, method: 'ean', reasons: ['Same barcode'] };
  for (const key of ['ram', 'storage']) if (a[key] && b[key] && a[key] !== b[key]) return no(`Different ${key}`);

  const reasons = [];
  let colorScore = 0;
  if (a.color && b.color) {
    const [x, y] = [words(a.color), words(b.color)];
    if (a.color === b.color) colorScore = 0.1;
    else if (subset(x, y) || subset(y, x)) {
      colorScore = 0.04;
      reasons.push(`Colour names differ: ${a.color} and ${b.color}`);
    } else return no('Different colour');
  } else reasons.push('Colour is missing on one side');

  if (a.modelNumber && b.modelNumber) {
    if (a.modelNumber === b.modelNumber) return { score: a.category === 'mobiles' && colorScore < 0.1 ? 0.9 : 0.98, method: 'model-number', reasons: ['Same model number', ...reasons] };
    if (a.category === 'laptops') return no('Different model number');
  }

  const [x, y] = [new Set(a.modelTokens), new Set(b.modelTokens)];
  const same = x.size === y.size && subset(x, y);
  if (a.category === 'laptops') {
    // Laptops share a name across dozens of configurations. Without a model number a person decides.
    const shared = [...x].filter((t) => y.has(t)).length / Math.max(new Set([...x, ...y]).size, 1);
    if (a.processor && b.processor && a.processor !== b.processor) return no('Different processor');
    const known = ['ram', 'storage', 'processor'].filter((k) => a[k] && a[k] === b[k]).length;
    return { score: Math.min(0.85, shared * 0.6 + known * 0.1), method: 'attributes', reasons: ['No model number on both sides', ...reasons] };
  }
  if (!same) return no('Different model name');

  let score = 0.7 + colorScore;
  for (const key of ['ram', 'storage']) {
    if (a[key] && b[key]) score += 0.1;
    else reasons.push(`${key === 'ram' ? 'RAM' : 'Storage'} is missing on one side`);
  }
  // iPhones never list RAM, so its absence on both sides is not a doubt.
  if (!a.ram && !b.ram) score += 0.1;
  if (Boolean(a.network) !== Boolean(b.network)) {
    score -= 0.06;
    reasons.push('Only one side says 5G');
  }
  return { score: Math.round(score * 100) / 100, method: 'attributes', reasons: reasons.length ? reasons : ['Same model, memory and colour'] };
}

/** Best candidates first. */
export const rankCandidates = (id, products) =>
  products
    .map((p) => ({ product: p._id, ...scoreMatch(id, { brand: id.brand, category: id.category, ...p.match, processor: p.facets?.find((f) => f.k === 'processor')?.v.toLowerCase() }) }))
    .filter((c) => c.score >= REVIEW_MATCH)
    .sort((a, b) => b.score - a.score);
