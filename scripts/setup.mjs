// One command that puts the site on YOUR Cloudflare account. Safe to run again: it never deletes or overwrites data.
//   npx wrangler login        (once, on a computer)   or set CLOUDFLARE_API_TOKEN + CLOUDFLARE_ACCOUNT_ID
//   npm run setup
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { createInterface } from 'node:readline/promises';
const NAME = process.env.CF_PROJECT || readFileSync('wrangler.toml', 'utf8').match(/^name = "(.+)"/m)[1], DB = readFileSync('wrangler.toml', 'utf8').match(/database_name = "(.+)"/)[1];
function wr(args, { input, quiet, soft } = {}) {
  const r = spawnSync('npx', ['wrangler', ...args], { input, encoding: 'utf8', stdio: [input == null ? 'inherit' : 'pipe', 'pipe', 'pipe'], env: { ...process.env, CI: '1' }, shell: process.platform === 'win32' });
  if (r.status !== 0 && !soft) { console.error(r.stdout, r.stderr); console.error('\nStopped at: wrangler ' + args.slice(0, 3).join(' ')); process.exit(1); }
  if (!quiet) console.log(r.stdout.trim());
  return r;
}
const parse = (s) => JSON.parse(s.slice(s.search(/[[{]/)));
const step = (s) => console.log('\n== ' + s);

step('Database');
let db = parse(wr(['d1', 'list', '--json'], { quiet: true }).stdout).find((d) => d.name === DB);
if (!db) { wr(['d1', 'create', DB], { quiet: true }); db = parse(wr(['d1', 'list', '--json'], { quiet: true }).stdout).find((d) => d.name === DB); }
if (!db) { console.error('Could not create the database'); process.exit(1); }
const id = db.uuid || db.database_id;
writeFileSync('wrangler.toml', readFileSync('wrangler.toml', 'utf8').replace(/database_id = ".*"/, `database_id = "${id}"`));
console.log(`${DB} is ready (${id})`);
wr(['d1', 'migrations', 'apply', 'DB', '--remote']);
const count = (t) => parse(wr(['d1', 'execute', 'DB', '--remote', '--json', '--command', `SELECT COUNT(*) n FROM ${t}`], { quiet: true }).stdout)[0].results[0].n;
if (count('areas') === 0) { step('Adding districts, upazilas and unions'); wr(['d1', 'execute', 'DB', '--remote', '--yes', '--file', 'seed/01_areas.sql'], { quiet: true }); }
if (count('places') === 0 && count('submissions') === 0) { step('Adding Feni Sadar services'); wr(['d1', 'execute', 'DB', '--remote', '--yes', '--file', 'seed/02_feni-sadar.sql'], { quiet: true }); }
console.log(`areas ${count('areas')}, places ${count('places')}`);

step('Pages project');
wr(['pages', 'project', 'create', NAME, '--production-branch', 'main'], { quiet: true, soft: true }); // "already exists" is fine
const have = wr(['pages', 'secret', 'list', '--project-name', NAME], { quiet: true }).stdout;
const secret = (k, v) => wr(['pages', 'secret', 'put', k, '--project-name', NAME], { input: v, quiet: true });
if (!have.includes('SESSION_SECRET')) { secret('SESSION_SECRET', randomBytes(32).toString('hex')); console.log('SESSION_SECRET created'); }
if (process.env.ADMIN_PASSWORD || !have.includes('ADMIN_PASSWORD')) {
  let pw = process.env.ADMIN_PASSWORD;
  if (!pw && process.stdin.isTTY) { const rl = createInterface({ input: process.stdin, output: process.stdout }); pw = await rl.question('Choose an admin password (12 characters or more): '); rl.close(); }
  if (!pw || pw.length < 12) { console.error('ADMIN_PASSWORD must be 12 characters or more'); process.exit(1); }
  secret('ADMIN_PASSWORD', pw); console.log('ADMIN_PASSWORD saved');
}
step('Publishing');
wr(['pages', 'deploy', '--project-name', NAME, '--branch', 'main', '--commit-dirty=true']);
console.log(`\nDone. Your own address is shown above (normally https://${NAME}.pages.dev). Admin panel: /admin`);
