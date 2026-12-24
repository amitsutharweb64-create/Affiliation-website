import { z } from 'zod';
import { MERCHANT_IDS, isMerchantUrl } from '../config/merchants.js';

const id = z.string().regex(/^[a-f\d]{24}$/i, 'Choose an item from the list');
const optionalId = z.preprocess((v) => (v === '' ? null : v), id.nullish());
const text = (max, min = 0) => z.string().trim().min(min, min ? 'This field is required' : undefined).max(max, `Use ${max} characters or fewer`);
const slug = z.string().trim().toLowerCase().max(120).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use lowercase letters, numbers and hyphens').or(z.literal('')).optional();
const merchant = z.enum(MERCHANT_IDS);
const date = z.preprocess((v) => (v === '' ? null : v), z.coerce.date().nullish());
const seo = z.object({ title: text(70).optional(), description: text(170).optional(), noindex: z.boolean().optional() }).optional();
const image = z.object({ url: z.string().url().startsWith('https://'), publicId: z.string().max(200).optional(), alt: text(160).optional(), licence: z.enum(['owned', 'licensed']) });
const optionalImage = image.nullish();
const order = z.coerce.number().int().min(0).max(9999).optional();
const link = (o, ctx) => {
  if (o.url && o.merchant && !isMerchantUrl(o.merchant, o.url)) ctx.addIssue({ code: 'custom', path: ['url'], message: `Use an https link on ${o.merchant === 'amazon' ? 'amazon.in' : 'flipkart.com'}` });
};

export const schemas = {
  login: z.object({ email: z.string().trim().toLowerCase().email('Enter a valid email'), password: z.string().min(1, 'Enter your password').max(200) }),
  password: z.object({ current: z.string().min(1).max(200), next: z.string().min(12, 'Use at least 12 characters').max(200) }),
  event: z.object({ type: z.enum(['click', 'view']), product: id.optional(), deal: id.optional(), merchant: merchant.optional(), placement: text(40).optional(), path: text(200).optional(), referrer: text(500).optional() }),
  contact: z.object({ name: text(80, 1), email: z.string().trim().email('Enter a valid email').max(160), subject: text(120, 1), message: text(4000, 10), website: z.string().max(200).optional() }),
  category: z.object({ name: text(60, 1), slug, icon: text(40).optional(), description: text(600).optional(), filters: z.array(z.object({ key: z.string().regex(/^[a-z][a-zA-Z0-9]*$/), label: text(40, 1) })).max(12).optional(), image: optionalImage, order, active: z.boolean().optional(), seo }),
  brand: z.object({ name: text(60, 1), slug, description: text(600).optional(), logo: optionalImage, active: z.boolean().optional(), seo }),
  product: z.object({
    name: text(200, 1), slug, category: id, brand: id, status: z.enum(['draft', 'published', 'archived']).optional(), featured: z.boolean().optional(),
    summary: text(400).optional(), description: text(20_000).optional(), highlights: z.array(text(200, 1)).max(12).optional(), images: z.array(image).max(12).optional(),
    specs: z.array(z.object({ group: text(80, 1), items: z.array(z.object({ label: text(120, 1), value: text(600, 1) })).max(80) })).max(30).optional(),
    facets: z.array(z.object({ k: text(40, 1), v: text(80, 1) })).max(20).optional(),
    match: z.object({ modelTokens: z.array(text(40)).max(12), modelNumber: text(60), ram: text(20), storage: text(20), color: text(60), network: text(10) }).partial().optional(),
    seo
  }),
  link: z.object({ product: id, merchant, url: text(2000, 1), note: text(200).optional(), active: z.boolean().optional() }).superRefine(link),
  deal: z.object({ title: text(200, 1), description: text(500).optional(), merchant, product: optionalId, url: text(2000, 1), couponCode: text(40).optional(), image: optionalImage, active: z.boolean().optional(), startsAt: date, endsAt: date }).superRefine(link),
  banner: z.object({ title: text(90, 1), text: text(200).optional(), linkUrl: text(500, 1).regex(/^(\/(?!\/)|https:\/\/)/, 'Start the link with / or https://'), linkLabel: text(40, 1), image: optionalImage, order, active: z.boolean().optional(), startsAt: date, endsAt: date }),
  blog: z.object({ title: text(160, 1), slug, type: z.enum(['guide', 'article']).optional(), excerpt: text(300, 1), body: text(100_000, 1), cover: optionalImage, category: optionalId, products: z.array(id).max(12).optional(), author: text(80).optional(), status: z.enum(['draft', 'published']).optional(), seo }),
  page: z.object({ title: text(120, 1), body: text(60_000).optional(), seo }),
  rule: z.object({ merchant, query: text(120, 2), category: id, maxItems: z.coerce.number().int().min(1).max(50).optional(), autoPublish: z.boolean().optional(), active: z.boolean().optional() }),
  preview: z.object({ merchant, query: text(120, 2), category: id, maxItems: z.coerce.number().int().min(1).max(50).default(10) }),
  import: z.object({ merchant, query: text(120, 2), category: id, maxItems: z.coerce.number().int().min(1).max(50).default(10), publish: z.boolean().default(false), only: z.array(z.string().max(60)).max(50).optional() }),
  resolve: z.object({ action: z.enum(['link', 'create', 'ignore']), productId: id.optional() }).refine((v) => v.action !== 'link' || v.productId, 'Choose a product to join'),
  merge: z.object({ keep: id, remove: id })
};
