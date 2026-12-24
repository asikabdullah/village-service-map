# গ্রাম সেবা ম্যাপ / Village Service Map

A Bangla village service hub for Bangladesh. One page per village, union and upazila: hospital, school, police, bank, market prices, blood donors, notices and local shops.

**You own all of it.** The code is in your GitHub, the database is in your Cloudflare account, the admin password is yours. There is no paid API and no tracking.

| Read this | For |
|---|---|
| [docs/DEPLOY.md](docs/DEPLOY.md) | Putting it online for free, from a phone or a computer |
| [docs/ADMIN.md](docs/ADMIN.md) | Daily work: approve, edit, add villages, import |
| [docs/BACKUP.md](docs/BACKUP.md) | Backup, export, restore, moving away from Cloudflare |
| [docs/EARNING.md](docs/EARNING.md) | Free listing, featured pin, sponsor slot, bKash/Nagad record |
| [docs/DATA-LICENSES.md](docs/DATA-LICENSES.md) | Where the data comes from and what the licences ask of you |

## What is inside at the start

- 64 districts, 495 upazilas and 4,541 unions, each with its own page in Bangla and English
- Feni Sadar: 168 real services from open data, Feni Pourashava, and 127 villages in 11 unions, taken from the unions' own websites. Chonua's village list is empty on purpose ([why](docs/ADMIN.md#villages))
- No invented data. Prices, notices, donors and shops start empty and are filled by you and local people

## Run it on your computer

```bash
npm ci
cp .dev.vars.example .dev.vars
npm run db:local
npm run dev
```

Open http://localhost:8788. The local admin password is in `.dev.vars`. Run `npm test` before you publish a change.

## Where things are

| Path | What |
|---|---|
| `src/pages.js` | Every public page and all its Bangla and English text |
| `src/admin.js`, `public/static/admin.js` | Admin server and admin screen |
| `public/static/schema.js` | All forms, categories and fields, in one place |
| `public/static/app.css` | Colours, fonts, spacing |
| `migrations/` | Database tables |
| `seed/`, `data/` | Starting data. `npm run seed:build` rebuilds the SQL |
