# Trazu 360

A price comparison website for phones and laptops. It shows the Amazon and Flipkart price for the same product side by side and sends buyers to the store through your affiliate links.

- `frontend`: the website and admin panel (Next.js, for Vercel)
- `backend`: the API, price updates and imports (Express and MongoDB, for Render)
- `docs/ARCHITECTURE.md`: sitemap, database design, visual design and roadmap

## Read this first: API access

**Amazon.** The old Product Advertising API (PA-API 5) stopped working in May 2026. If your Amazon keys are an *access key* and *secret key*, they cannot be used. Create new ones:

1. Sign in to [Associates Central India](https://affiliate-program.amazon.in) and open **Tools > Creators API**.
2. Create an application, then add a credential.
3. Copy the **Credential ID**, **Secret** and **Version**. The secret is shown once.

Amazon asks for an approved Associates account with 10 qualifying sales in the last 30 days. Until you have that, its API answers with an "access refused" message. The rest of the site still works: you can add products yourself and paste your own Amazon affiliate links in **Admin > Affiliate links**. They show a "Check on Amazon" button without a price, because Amazon only allows prices that come from its API.

**Flipkart.** Sign in at affiliate.flipkart.com and open **API > API Token**. Making a new token turns off the old one.

**No Flipkart key yet?** Set `FLIPKART_MOCK=true` in `backend/.env` and restart the backend. Imports, matching and price updates then use ten invented products. Search for `demo`, `mobile` or `laptop` in **Admin > APIs and imports**. It turns itself off in production and as soon as both real keys are filled in. Delete the demo products before you launch, above all if your local and live sites share a database.

## Run it on your computer

**The quick way:** open this folder in VS Code, choose Terminal > New Terminal and run `node start.mjs`. It does every step below, and starts the site again whenever you run it. If it stops, `setup-log.txt` says why.

**Step by step:**

You need [Node.js 20.9 or later](https://nodejs.org) (22 is a good choice), about 2 GB of free disk space, and a MongoDB database. A free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster is the easiest.

### 1. Start the backend

```
cd backend
npm install
copy .env.example .env
```

On Mac or Linux use `cp` in place of `copy`. Open `.env` and fill in:

- `MONGODB_URI`: Atlas > Connect > Drivers. Add a database name before the `?`, such as `/taraju?`.
- `JWT_SECRET`, `PROXY_SECRET` and `CRON_SECRET`: run this once for each.
  `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`
- Your Amazon, Flipkart and Cloudinary keys, if you have them.
- `ADMIN_NAME`, `ADMIN_EMAIL` and `ADMIN_PASSWORD` (12 characters or more).

Then run:

```
npm run check-apis
npm run setup
npm run create-admin
npm run dev
```

| Command | What it does |
| --- | --- |
| `npm run check-apis` | Tests your store keys and lists what each one may read. Needs no database |
| `npm run setup` | Adds indexes, categories, page text and two guides. Adds no products |
| `npm run create-admin` | Creates your admin login. Delete `ADMIN_PASSWORD` from `.env` afterwards |
| `npm run dev` | Starts the API at http://localhost:5000 |
| `npm test` | Tests product matching, price reading and link safety |

### 2. Start the website

In a second terminal:

```
cd frontend
npm install
copy .env.example .env.local
npm run dev
```

Put the same `PROXY_SECRET` in `.env.local`. Open http://localhost:3000 for the site and http://localhost:3000/admin for the admin panel.

### 3. Add your first products

1. Open **Admin > APIs and imports** and press **Test connection**.
2. Under **Import products**, search for a brand and model, tick the right results and import them as drafts.
3. Import the same model from the other store. Matching versions join by themselves. Uncertain ones wait under **Matching**.
4. Check the drafts under **Products**, tick them and press **Publish**.
5. Add an automatic import so new products arrive every night.

## Put it online

Put this folder in a GitHub repository first. The `.gitignore` files keep your `.env` files out of it.

**Database (MongoDB Atlas).** Create a cluster in Mumbai and a database user. Under Network Access, allow the outbound addresses that Render lists for your service (Service > Connect > Outbound).

**Backend (Render).** Choose New > Blueprint and select the repository. `render.yaml` sets up everything and asks for your keys. Then open the Shell tab and run `npm run setup` and `npm run create-admin`, with the `ADMIN_` values added in Environment for that moment only.

**Website (Vercel).** Import the repository and set **Root Directory** to `frontend`. Add these variables:

| Variable | Value |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Your website address, such as `https://example.in` |
| `NEXT_PUBLIC_SITE_NAME` | Your site name |
| `API_URL` | The Render address, such as `https://taraju-api.onrender.com` |
| `PROXY_SECRET` | The same value as on Render |

Set `FRONTEND_URL` on Render to the website address, then restart both.

**Price updates.** They run inside the backend, so it must stay awake. The blueprint uses Render's paid Starter plan for this. On the free plan the server sleeps and updates stop. You can keep it free by setting `ENABLE_CRON=false` and having an outside scheduler send a POST request to `/api/v1/cron/prices-amazon`, `/prices-flipkart`, `/expire`, `/deals`, `/trends` and `/import-rules` with the header `x-cron-secret`. Run one backend instance only, because request limits are counted per instance.

## Before you launch

- Run `npm run build` in `frontend` and click through the site once with real products.
- Add your website address to your Amazon Associates and Flipkart affiliate profiles.
- Have the privacy policy and affiliate disclosure checked. Edit them in **Admin > Pages and SEO**.
- Submit `https://your-site/sitemap.xml` in Google Search Console.

## Rules the site follows for you

| Rule | How |
| --- | --- |
| Amazon content may be kept for 24 hours at most | The database deletes each offer after 24 hours, and an open page hides its price at that moment |
| Amazon images may not be copied | They load from Amazon and skip the image optimiser. Cloudinary is only for images you own or license |
| Links may not be hidden behind a redirect | Buy buttons link straight to the store. The click is counted separately |
| No price history or price alerts for Amazon | Not built. Ask Amazon for written approval first |
| No Amazon ratings or reviews | Not collected |
| Prices need a time and a notice | Both appear with every price |

Store rules change. Read the current [Amazon policies](https://affiliate-program.amazon.in/help/operating/policies) and your Flipkart agreement before launch.

## Change the name

Set `NEXT_PUBLIC_SITE_NAME` in the frontend and `SITE_NAME` in the backend. To change the name inside saved pages and guides too, run `node src/scripts/renameSite.js "Old name" "New name"` in `backend`. The site was called Taraju before, and internal names such as the database keep that word. The mark is in `frontend/src/components/site/Logo.jsx` and the browser icons are `icon.svg`, `favicon.ico` and `apple-icon.png` in `frontend/src/app`. Colours are at the top of `frontend/src/app/globals.css`.

## When something goes wrong

| What you see | What to do |
| --- | --- |
| "Fix these settings in .env" | The message lists the missing values |
| Amazon: "rejected the credential" | Check the ID, secret and version. PA-API keys do not work |
| Amazon: "refused access" | The account does not meet the sales rule yet, or the partner tag belongs to another account |
| Every visitor is limited at once | `PROXY_SECRET` is different on Vercel and Render |
| "The server is not responding" | The backend is off or starting. Free servers take up to a minute |
| A phone shows the wrong price | Open it in Admin > Products and press the unlink icon beside the wrong listing |
