# Architecture

## How the parts connect

```
Visitor ── Next.js on Vercel ──(PROXY_SECRET)── Express on Render ── MongoDB Atlas
   │         pages, admin,                        API, jobs            products, offers, logs
   │         /api/backend/*                          │
   │                                                 ├── Amazon Creators API
   └── Buy link goes straight to the store           ├── Flipkart Affiliate API
                                                     └── Cloudinary (your images)
```

The browser only talks to the website. `/api/backend/*` passes requests to the backend, so the admin cookie is first-party, the API keys stay on the server and the backend knows which requests to trust.

Backend folders follow MVC: `routes` > `middleware` and `validators` > `controllers` > `services` > `models`. `integrations` holds one client and one normalizer for each store.

## Sitemap

| Address | Page |
| --- | --- |
| `/` | Home |
| `/products`, `/products/[slug]` | Catalogue, product |
| `/category/[slug]`, `/brand/[slug]`, `/brands` | Lists |
| `/search?q=` | Search results (not indexed) |
| `/compare?items=a,b` | Up to four products side by side |
| `/deals` | Deals and offers |
| `/blog`, `/blog/[slug]` | Buying guides |
| `/about`, `/contact`, `/privacy-policy`, `/affiliate-disclosure` | Fixed pages |
| `/sitemap.xml`, `/robots.txt` | For search engines |
| `/admin` | Dashboard, analytics, messages, products, categories, brands, matching, APIs and imports, links, logs, deals, banners, guides, pages and SEO, account |

## Database

| Collection | Holds | Removed after |
| --- | --- | --- |
| `Product` | One exact variant: your name, text, images, specifications and matching keys | Never |
| `Category`, `Brand` | Names, filters and search settings | Never |
| `MerchantListing` | Store product ID joined to a product | Never |
| `OfferData` | Everything a store returned: price, stock, title, image links, specifications | 24 hours |
| `AffiliateLink` | Buy links, from imports or added by you | Never |
| `Deal` | Offers. Flipkart API deals carry a removal time | 24 hours for API deals |
| `MatchReview` | Uncertain matches waiting for a decision | 24 hours |
| `ClickEvent` | Views and store clicks without IP addresses | 400 days |
| `SyncLog` | What each job did | 90 days |
| `Blog`, `Page`, `Banner`, `ImportRule`, `Admin` | Content and settings | Never |
| `ContactMessage` | Contact form | 1 year |
| `JobLock` | Stops a job running twice at once | 30 minutes |

`Product` is separate from `OfferData` because of licensing. Your records stay, and store content removes itself.

## Matching

1. Read brand, model, RAM, storage, colour and model number from the store's title and fields.
2. Refuse accessories, refurbished items, and phones without a storage size.
3. Any contradiction rejects a pair: different RAM, storage, colour, or a word such as Pro or Plus.
4. A score of 0.95 or more joins by itself. 0.70 to 0.94 waits for a person. Lower makes a new product.
5. Laptops join automatically only on the same model number or barcode.

## Jobs (India time)

| Job | When |
| --- | --- |
| Amazon and Flipkart prices | Every 10 minutes, oldest first, each price at most hourly |
| Remove old prices | Every 15 minutes |
| Flipkart deals | Every 3 hours |
| Popularity | Every hour, from this site's own visits |
| Automatic imports | 3:30 am |

At 1 request a second and 10 products a request, Amazon's starting allowance covers about 3,300 products an hour if the daily limit of 8,640 requests is spread evenly.

## Visual design

The idea is a pair of scales ("taraju"). Every comparison is drawn as a beam, and the cheaper store sits lower.

| Token | Value | Use |
| --- | --- | --- |
| Leaf deep, leaf | `#084a3c`, `#0b6350` | Header band, buttons, links |
| Marigold | `#f8a91f` | Buy buttons, lowest price, the scale's pivot |
| Ink, muted | `#17332c`, `#52695f` | Text |
| Mist, line | `#eef4f1`, `#d3dfda` | Quiet areas, borders |

Type is Anek Latin, by the Indian foundry Ek Type. Headings use its wide cut and prices its narrow cut.

Motion: Framer Motion for the beam, menus, filters, the compare tray and page changes. GSAP ScrollTrigger for grid reveals and the matching explanation. Swiper for carousels and the gallery. All of it respects the reduced-motion setting, and nothing is hidden from search engines.

## Security

- Admin cookie is HTTP-only and same-site. Changes also need a custom header.
- Five wrong passwords lock the account for 15 minutes. Changing the password or signing out ends every session.
- All admin input is validated. Buy links must be on the store's own domain.
- Uploads are checked by content, not by file name.

## Roadmap

| Phase | State |
| --- | --- |
| 1 to 7: setup, design, backend, admin, website, integrations, animation, SEO, security | Written |
| 8: install, build, test with real keys, deploy | Your keys and hosting accounts are needed |

Next features and where they fit:

- **Accounts and wishlist**: a `User` model beside `Admin`, reusing `auth.service.js`.
- **Reviews**: a `Review` model with moderation in admin. Collect your own, never Amazon's.
- **Price history and alerts**: a snapshot in `saveOffer()` for stores that allow it. Amazon does not without approval.
- **More stores**: add an entry in `config/merchants.js` and a provider in `integrations/index.js`. The balance beam compares two stores, so three or more need a list in its place.
- **Commission reports**: import the stores' earnings files beside `ClickEvent`.
