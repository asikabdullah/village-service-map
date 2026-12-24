# Put it online (free)

You need a free [Cloudflare](https://dash.cloudflare.com/sign-up) account and a free GitHub account, both in **your** name and email. You do not need a card for what this site uses. Choose way A or way B.

## Way A: GitHub does the work (a phone is enough)

1. Put this code in your GitHub repository. Private is best: the weekly database backup only runs in a private repository. Public also works, because no password or visitor data is stored in the code, but then make your backups by hand ([BACKUP.md](BACKUP.md)).
2. In Cloudflare, copy your **Account ID** (Workers & Pages, right side).
3. In Cloudflare: My Profile > API Tokens > Create Token > Custom token. Give it:
   - Account > **Cloudflare Pages** > Edit
   - Account > **D1** > Edit
4. In GitHub: your repository > Settings > Secrets and variables > Actions > New repository secret. Add three:

| Name | Value |
|---|---|
| `CLOUDFLARE_API_TOKEN` | the token from step 3 |
| `CLOUDFLARE_ACCOUNT_ID` | the ID from step 2 |
| `ADMIN_PASSWORD` | your own admin password, 12 characters or more, used nowhere else |

5. GitHub > Actions > **Deploy** > Run workflow.

It creates the database, adds the starting data and publishes the site. The address is in the last lines of the log, normally `https://village-service-map.pages.dev`. If that name is taken, Cloudflare adds a few letters. After this, every change you push to `main` is published by itself.

## Way B: from a computer

Install [Node.js 22](https://nodejs.org), then in the project folder:

```bash
npm ci
```

```bash
npx wrangler login
```

```bash
npm run build && npm run setup
```

It asks you to choose the admin password. You can run it again any time; it never deletes data.

## Check it

1. Open the site and search `ফেনী সদর`.
2. Open `/admin` and log in.
3. Go to **সেটিংস** and fill in your contact number.
4. Send a test entry from `/add`, approve it, then delete it.

## Your own domain

You buy the domain yourself; this is the only thing that costs money, and it is optional. In Cloudflare: Workers & Pages > village-service-map > Custom domains. Then set `SITE_URL = "https://yourdomain.com"` in `wrangler.toml` and publish again, so Google sees one address.

## Google

Add the site in [Google Search Console](https://search.google.com/search-console) and submit `https://YOUR-ADDRESS/sitemap.xml`. Union pages with no services in their upazila tell Google not to index them, because thousands of empty pages hurt a new site. They open up by themselves when you add data.

## Free limits (Cloudflare documentation, checked 24 December 2026)

| What | Free per day | What uses it |
|---|---|---|
| Page requests | 100,000 | Each page opened. Images, fonts and scripts do not count |
| Database rows read | 5,000,000 | A Feni Sadar page reads a few hundred rows. Pages are cached for 5 minutes |
| Database rows written | 100,000 | The first setup uses roughly 35,000 |
| Database size | 500 MB in total | The site starts at a few MB |

On the free plan, going over a limit stops the site until the reset at 00:00 UTC (6 am in Bangladesh). It does not send you a bill.

**Map pictures** come from OpenStreetMap's free server. It has a [usage policy](https://operations.osmfoundation.org/policies/tiles/) and gives no guarantee. The policy warns commercial sites in particular that access can be withdrawn at any time. Downloading map areas for offline use is not allowed, so the offline mode saves pages, not map pictures. The map opens only when someone asks for it, or by itself on large screens. Once the site earns money or gets busy, plan to change `TILE_URL` and `TILE_CREDIT` under `[vars]` in `wrangler.toml` to another provider. Nothing else needs to change.

## If something goes wrong

| You see | Do this |
|---|---|
| "সেটআপ বাকি আছে" on `/admin` | The password is missing or under 12 characters. Fix the `ADMIN_PASSWORD` secret, run Deploy again |
| "একটু সমস্যা হয়েছে" on every page | The database is not connected, or the daily limit is finished. Run Deploy again and read its log |
| Deploy says "Authentication error" | The token needs both permissions from step 3 |
| Forgot the password | Change the `ADMIN_PASSWORD` secret and run Deploy. All devices are logged out |
