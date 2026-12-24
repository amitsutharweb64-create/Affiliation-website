import { env } from '../config/env.js';

const site = env.siteName;
const email = env.contactEmail || 'the address on our Contact page';
const memory = [{ key: 'ram', label: 'RAM' }, { key: 'storage', label: 'Storage' }];

export const categories = [
  { slug: 'mobiles', name: 'Mobiles', icon: 'smartphone', order: 1, active: true, description: 'Compare mobile phone prices on Amazon and Flipkart by exact RAM, storage and colour.', filters: [...memory, { key: 'network', label: 'Network' }, { key: 'color', label: 'Colour' }] },
  { slug: 'laptops', name: 'Laptops', icon: 'laptop', order: 2, active: true, description: 'Compare laptop prices on Amazon and Flipkart, matched by model number.', filters: [...memory, { key: 'processor', label: 'Processor' }] },
  // Turn these on in Admin > Categories when you are ready to import them
  { slug: 'tablets', name: 'Tablets', icon: 'tablet', order: 3, active: false, filters: memory },
  { slug: 'tvs', name: 'TVs', icon: 'tv', order: 4, active: false, filters: [] },
  { slug: 'headphones', name: 'Headphones', icon: 'headphones', order: 5, active: false, filters: [] },
  { slug: 'smartwatches', name: 'Smartwatches', icon: 'watch', order: 6, active: false, filters: [] },
  { slug: 'cameras', name: 'Cameras', icon: 'camera', order: 7, active: false, filters: [] }
];

export const pages = [
  { slug: 'home', title: 'Home', seo: { title: `${site}: compare Amazon and Flipkart prices`, description: 'See the Amazon and Flipkart price for the same phone or laptop side by side, then buy from the store you prefer.' } },
  { slug: 'products', title: 'All products', seo: { title: 'All products', description: 'Browse phones and laptops with current Amazon and Flipkart prices.' } },
  { slug: 'deals', title: 'Deals', seo: { title: 'Deals and offers', description: 'Current deals and offers from Amazon and Flipkart.' } },
  { slug: 'blog', title: 'Guides', seo: { title: 'Buying guides', description: 'Plain advice for choosing phones and laptops in India.' } },
  { slug: 'compare', title: 'Compare', seo: { title: 'Compare products', description: 'Put up to four phones or laptops side by side.' } },
  { slug: 'contact', title: 'Contact us', body: `Tell us about a wrong price, a wrong match or anything else about the site. For orders, delivery, returns and refunds, please contact the store you bought from.`, seo: { title: 'Contact us', description: `Send a message to ${site}.` } },
  {
    slug: 'about', title: 'About us',
    body: `## What we do

${site} shows the Amazon and Flipkart price for the same product side by side, so you can see the difference before you buy.

## How prices get here

Prices come from the official affiliate services of each store. Every price shows the time it was last checked. When a price is too old to trust, we remove it and show a link to the store instead.

## How we match products

A phone with 128 GB is not the same product as the one with 256 GB, so we compare RAM, storage, colour and model number before joining two listings. When we are not certain, a person checks.

## How we earn

We may earn a commission when you buy through our links. The price you pay does not change. Read the [affiliate disclosure](/affiliate-disclosure).

## What we do not do

We do not sell products, take payments or deliver orders. You buy directly from the store.`,
    seo: { title: 'About us', description: `How ${site} compares Amazon and Flipkart prices.` }
  },
  {
    slug: 'affiliate-disclosure', title: 'Affiliate disclosure',
    body: `**As an Amazon Associate we earn from qualifying purchases.**

${site} takes part in the Amazon Associates Programme in India and the Flipkart Affiliate Programme. When you follow a store link on this site and buy something, the store may pay us a commission.

## What this means for you

- You pay the same price as you would without our link.
- Lists sorted by price are sorted by price only. Commission does not affect the order.
- We do not accept payment from brands to change a comparison.

## Prices and availability

Product prices and availability are accurate as of the date and time indicated and are subject to change. Any price and availability information displayed on the store at the time of purchase will apply to the purchase of the product.

Certain content that appears on this site comes from Amazon. This content is provided "as is" and is subject to change or removal at any time.

Amazon and Flipkart names and marks belong to their owners. ${site} is an independent website and is not run by either store.`,
    seo: { title: 'Affiliate disclosure', description: `How ${site} earns money from store links.` }
  },
  {
    slug: 'privacy-policy', title: 'Privacy policy',
    body: `This policy explains what ${site} collects and why. Have it checked by a legal adviser before launch, and update it if you add accounts, advertising or analytics tools.

## What we collect

- **Visits and link clicks.** We record the product, the store, the page, the type of device and the website you came from. We do not save your IP address. We use it to make a code that changes every day, so that we can count visitors without identifying them. These records are deleted after 400 days.
- **Contact messages.** When you write to us we keep your name, email address and message so that we can reply. Messages are deleted after one year.
- **Your compare list.** This is saved in your own browser only.

## What we do not collect

You do not need an account. We do not take payments or store card details.

## Store links

When you follow a link to Amazon or Flipkart, that store may set cookies to record that you came from this site. Its own privacy policy then applies.

## Images

Some product images load directly from Amazon or Flipkart servers. Those servers receive your IP address, as with any image on the web.

## Your choices

To ask for a copy of your messages, or to have them corrected or deleted, write to ${email}.`,
    seo: { title: 'Privacy policy', description: `What ${site} collects and how it is used.` }
  }
];

export const guides = [
  {
    slug: 'how-to-compare-phone-prices', type: 'guide', author: site,
    title: 'How to compare phone prices without comparing the wrong phone',
    excerpt: 'Two listings with the same name can be different products. Check these five things before you trust a lower price.',
    body: `The lowest price is only useful when it is for the same phone. Most mistakes come from comparing two versions that share a name.

## 1. Match RAM and storage

One model is often sold in three or four memory versions. Check both numbers. An 8 GB and 128 GB phone should not be compared with an 8 GB and 256 GB one.

## 2. Look at the suffix

Pro, Plus, Ultra, Lite and FE are separate models with different cameras, screens and batteries. "Pro" and "Pro+" are different phones too.

## 3. Check 4G or 5G

Some models are sold in both versions, and the 4G one often has a different processor.

## 4. Check the condition

Words such as renewed, refurbished and open box mean the phone is not new. Its warranty may be shorter as well.

## 5. Read the price carefully

The large number may include a bank offer or an exchange value. Find the price you would pay without either, then subtract only the offers you can really use.

## Before you pay

- Check the seller's name and whether the brand's warranty applies.
- Read the return terms on the product page. They differ by store and by product.
- Compare the final amount at checkout, including delivery.`,
    seo: { title: 'How to compare phone prices properly', description: 'Five checks that stop you comparing two different phones.' }
  },
  {
    slug: 'laptop-specifications-explained', type: 'guide', author: site,
    title: 'Laptop specifications that matter, and the ones that cause confusion',
    excerpt: 'What to look for in the processor, memory, storage and screen, and why the model number is the most useful line on the page.',
    body: `Laptop names are reused across dozens of versions. The specifications tell you what you are really buying.

## Model number

This is the code such as the one printed under the laptop. Two laptops with the same name and different model numbers can have different processors and screens. When you compare two stores, compare this code first.

## Processor

Read the whole name, not only "i5" or "Ryzen 5". The generation matters, and so does the letter at the end. U usually means built for battery life, and H means built for speed.

## Memory

8 GB is enough for browsing and office work. 16 GB is a safer choice if you keep many tabs open, edit photos or plan to keep the laptop for several years. Check whether memory can be added later, because on many thin laptops it cannot.

## Storage

Choose an SSD. 512 GB suits most people. If the laptop has a spare slot, you can add more later.

## Screen

Resolution is only one part. Brightness decides whether you can work near a window, and an IPS or OLED panel keeps its colours when seen from the side.

## Weight and ports

If you carry the laptop daily, the difference between 1.4 kg and 1.9 kg is easy to feel. Check that it has the ports you need, and whether it charges over USB-C.`,
    seo: { title: 'Laptop specifications explained', description: 'How to read a laptop listing and compare the right version.' }
  }
];
