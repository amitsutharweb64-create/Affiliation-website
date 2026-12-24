'use client';
import { date, dateTime } from '@/lib/format';
import { Badge } from './parts';

export const STORES = [['amazon', 'Amazon'], ['flipkart', 'Flipkart']];
export const storeName = (id) => STORES.find(([v]) => v === id)?.[1] ?? id;
const JOBS = { prices: 'Price update', import: 'Import', 'import-rules': 'Automatic import', deals: 'Deals update', trends: 'Popularity update', expire: 'Old price removal' };
export const jobName = (log) => `${JOBS[log.job] ?? log.job}${log.merchant ? `, ${storeName(log.merchant)}` : ''}`;
const shown = (r) => <Badge tone={r.active ? 'good' : 'plain'}>{r.active ? 'On' : 'Off'}</Badge>;
const active = { name: 'active', label: 'Show on the site', type: 'check', initial: true };
const seo = { name: 'seo', type: 'seo' };
const slug = { name: 'slug', label: 'Web address name', hint: 'Lowercase letters, numbers and hyphens. Made from the name when empty.', max: 120 };
const store = { name: 'merchant', label: 'Store', type: 'select', options: STORES, required: true, initial: 'amazon' };
const Title = ({ children, sub }) => <span className="block max-w-md"><b className="block font-semibold leading-snug">{children}</b>{sub && <span className="block truncate text-sm text-muted">{sub}</span>}</span>;

export const RESOURCES = {
  categories: {
    title: 'Categories', one: 'Category', path: 'categories', text: 'Switch a category on when you are ready to import products into it.', empty: 'Run "npm run setup" in the backend to add the standard categories.',
    columns: [{ key: 'name', label: 'Name', render: (r) => <Title sub={`/category/${r.slug}`}>{r.name}</Title> }, { key: 'filters', label: 'Filters', render: (r) => r.filters?.map((f) => f.label).join(', ') || 'None' }, { key: 'order', label: 'Order' }, { key: 'active', label: 'Status', render: shown }],
    fields: [{ name: 'name', label: 'Name', required: true, max: 60 }, slug, { name: 'icon', label: 'Icon', type: 'select', required: true, initial: 'package', options: ['smartphone', 'laptop', 'tablet', 'tv', 'headphones', 'watch', 'camera', 'package'].map((v) => [v, v[0].toUpperCase() + v.slice(1)]) }, { name: 'description', label: 'Description', type: 'textarea', max: 600 }, { name: 'filters', label: 'Filters', type: 'rows', columns: [['key', 'Key, such as ram'], ['label', 'Label, such as RAM']], add: 'Add a filter', hint: 'The importer fills ram, storage, color, network and processor.' }, { name: 'order', label: 'Order', type: 'number', min: 0, initial: 0 }, { name: 'image', label: 'Image', type: 'image', folder: 'categories' }, active, seo]
  },
  brands: {
    title: 'Brands', one: 'Brand', path: 'brands', text: 'Imports add new brands by themselves.', empty: 'Brands appear here after your first import.',
    columns: [{ key: 'name', label: 'Name', render: (r) => <Title sub={`/brand/${r.slug}`}>{r.name}</Title> }, { key: 'active', label: 'Status', render: shown }],
    fields: [{ name: 'name', label: 'Name', required: true, max: 60 }, slug, { name: 'description', label: 'Description', type: 'textarea', max: 600 }, { name: 'logo', label: 'Logo', type: 'image', folder: 'brands' }, active, seo]
  },
  links: {
    title: 'Affiliate links', one: 'Link', path: 'links', text: 'Imports create a link for each listing. Add your own to replace it: your link is always used first.', empty: 'Links appear here after your first import.', nameOf: (r) => `link for ${r.product?.name ?? 'a deleted product'}`,
    filter: { key: 'merchant', label: 'All stores', options: STORES },
    columns: [{ key: 'product', label: 'Product', render: (r) => <Title sub={r.url}>{r.product?.name ?? 'Deleted product'}</Title> }, { key: 'merchant', label: 'Store', render: (r) => storeName(r.merchant) }, { key: 'source', label: 'Added by', render: (r) => (r.source === 'manual' ? 'You' : 'Import') }, { key: 'active', label: 'Status', render: shown }],
    fields: [{ name: 'product', label: 'Product', type: 'product', required: true }, store, { name: 'url', label: 'Link', type: 'url', required: true, hint: 'Must be on amazon.in or flipkart.com and include your tracking ID.' }, { name: 'note', label: 'Note', max: 200 }, { ...active, label: 'Use this link' }]
  },
  deals: {
    title: 'Deals and offers', one: 'Deal', path: 'deals', text: 'Flipkart offers arrive automatically. Only add offers you have checked on the store.', empty: 'Add a deal, or connect the Flipkart API to receive its offers.', nameOf: (r) => r.title,
    filter: { key: 'merchant', label: 'All stores', options: STORES },
    columns: [{ key: 'title', label: 'Deal', render: (r) => <Title sub={r.product?.name ?? r.url}>{r.title}</Title> }, { key: 'merchant', label: 'Store', render: (r) => storeName(r.merchant) }, { key: 'source', label: 'Added by', render: (r) => (r.source === 'manual' ? 'You' : 'Flipkart API') }, { key: 'endsAt', label: 'Ends', render: (r) => (r.endsAt ? dateTime(r.endsAt) : 'No end date') }, { key: 'active', label: 'Status', render: (r) => (r.endsAt && new Date(r.endsAt) < new Date() ? <Badge tone="plain">Ended</Badge> : shown(r)) }],
    fields: [{ name: 'title', label: 'Title', required: true, max: 200 }, { name: 'description', label: 'Description', type: 'textarea', max: 500 }, store, { name: 'url', label: 'Affiliate link', type: 'url', required: true }, { name: 'product', label: 'Product', type: 'product', hint: 'Join a product to show its live price on the deal.' }, { name: 'couponCode', label: 'Coupon code', max: 40 }, { name: 'startsAt', label: 'Starts', type: 'date' }, { name: 'endsAt', label: 'Ends', type: 'date', hint: 'The deal disappears at this time.' }, { name: 'image', label: 'Image', type: 'image', folder: 'deals' }, active]
  },
  banners: {
    title: 'Homepage banners', one: 'Banner', path: 'banners', text: 'Shown below the top section of the homepage, lowest order first.', empty: 'Add a banner to announce a sale or point to a guide.', nameOf: (r) => r.title,
    columns: [{ key: 'title', label: 'Banner', render: (r) => <Title sub={r.linkUrl}>{r.title}</Title> }, { key: 'order', label: 'Order' }, { key: 'endsAt', label: 'Ends', render: (r) => (r.endsAt ? dateTime(r.endsAt) : 'No end date') }, { key: 'active', label: 'Status', render: shown }],
    fields: [{ name: 'title', label: 'Title', required: true, max: 90 }, { name: 'text', label: 'Text', type: 'textarea', max: 200 }, { name: 'linkUrl', label: 'Link', required: true, hint: 'A page on this site, such as /deals, or a full https address.' }, { name: 'linkLabel', label: 'Button text', required: true, max: 40 }, { name: 'image', label: 'Image', type: 'image', folder: 'banners' }, { name: 'order', label: 'Order', type: 'number', min: 0, initial: 0 }, { name: 'startsAt', label: 'Starts', type: 'date' }, { name: 'endsAt', label: 'Ends', type: 'date' }, active]
  },
  blogs: {
    title: 'Guides and articles', one: 'Article', path: 'blogs', empty: 'Write your first buying guide.', nameOf: (r) => r.title,
    filter: { key: 'status', label: 'Any status', options: [['published', 'Published'], ['draft', 'Draft']] },
    columns: [{ key: 'title', label: 'Title', render: (r) => <Title sub={`/blog/${r.slug}`}>{r.title}</Title> }, { key: 'status', label: 'Status', render: (r) => <Badge>{r.status}</Badge> }, { key: 'publishedAt', label: 'Published', render: (r) => (r.publishedAt ? date(r.publishedAt) : 'Not yet') }],
    fields: [{ name: 'title', label: 'Title', required: true, max: 160 }, slug, { name: 'excerpt', label: 'Short introduction', type: 'textarea', required: true, max: 300 }, { name: 'body', label: 'Article', type: 'markdown', required: true }, { name: 'products', label: 'Products to show at the end', type: 'products' }, { name: 'cover', label: 'Cover image', type: 'image', folder: 'blog' }, { name: 'type', label: 'Type', type: 'select', required: true, initial: 'guide', options: [['guide', 'Buying guide'], ['article', 'Article']] }, { name: 'category', label: 'Category', type: 'select', from: 'categories' }, { name: 'author', label: 'Author', max: 80 }, { name: 'status', label: 'Status', type: 'select', required: true, initial: 'draft', options: [['draft', 'Draft'], ['published', 'Published']] }, seo]
  },
  pages: {
    title: 'Pages and SEO', one: 'Page', path: 'pages', text: 'Edit the text of fixed pages and how each page appears in search results. Products, categories, brands and articles have their own search settings.', empty: 'Run "npm run setup" in the backend to add the standard pages.', nameOf: (r) => r.title, canCreate: false, canDelete: false,
    columns: [{ key: 'title', label: 'Page', render: (r) => <Title sub={r.slug === 'home' ? '/' : `/${r.slug}`}>{r.title}</Title> }, { key: 'seo', label: 'Search title', render: (r) => r.seo?.title ?? 'Automatic' }, { key: 'updatedAt', label: 'Updated', render: (r) => date(r.updatedAt) }],
    fields: [{ name: 'title', label: 'Title', required: true, max: 120 }, { name: 'body', label: 'Text', type: 'markdown' }, seo]
  }
};
