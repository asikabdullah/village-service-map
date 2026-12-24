# Backup, export and moving

You have three copies you can rely on. Use at least the first.

## 1. From the admin panel (weekly, a phone is enough)

**ব্যাকআপ** > **সব তথ্য নামান (JSON)**. This is the complete database. The CSV buttons give one table each, for Excel or Google Sheets.

The file has phone numbers of donors and customers. Keep it private.

## 2. Automatic, in GitHub

`Backup` in GitHub Actions saves the database every week and keeps it for 90 days. It runs only in a **private** repository. GitHub can switch off scheduled jobs in quiet repositories, so look at the Actions page once a month.

## 3. Cloudflare Time Travel

On the free plan, Cloudflare can take the database back to any minute of the last 7 days:

```bash
npx wrangler d1 time-travel restore village-service-map --timestamp="2026-12-24T10:00:00+06:00"
```

## Put a JSON backup back

This **replaces** everything now in the database. Take a fresh backup first.

```bash
node scripts/restore.mjs village-backup-2026-12-24.json restore.sql
```

```bash
npx wrangler d1 execute village-service-map --remote --file restore.sql
```

A big restore writes many rows and the free plan allows 100,000 a day.

## Leaving Cloudflare

Nothing keeps you there.

- **Data:** the backup is plain SQL/JSON. The test suite loads a full backup into ordinary SQLite and compares it on every run.
- **Code:** standard JavaScript that takes a web request and returns a page. To run it elsewhere, someone needs to write a small adapter for that host and its database. `src/db.js` and the SQL are plain SQLite.
- **Domain:** if you bought your own domain, point it at the new server. A `.pages.dev` address cannot be moved, which is the best reason to get your own domain once you have visitors.
