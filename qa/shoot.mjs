/**
 * Photographs every page of a built site, section by section and scroll step by scroll step, so two versions can be compared.
 *
 *   node qa/shoot.mjs before dist            all pages, all widths, into qa/before
 *   node qa/shoot.mjs after dist 1440 /      one width, one page
 *   LAYOUT=1 node qa/shoot.mjs after dist    only the reduced-motion pictures and the layout, in a minute
 *
 * Writes <out>/<width>/<page>/NN-section.jpg, a reduced-motion picture of the whole page in <out>/reduced, and the layout
 * of every piece of text in <out>/layout/<width>.json (wording, place in its section, size, font, colour).
 *
 * Needs Playwright: npm i --no-save playwright. Or set PLAYWRIGHT_FROM to a folder that has it.
 */
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';

const { chromium } = createRequire(process.env.PLAYWRIGHT_FROM ? join(resolve(process.env.PLAYWRIGHT_FROM), 'x.js') : import.meta.url)('playwright');
const [, , name = 'before', from = 'dist', onlyWidth, onlyPage] = process.argv;
const out = join(import.meta.dirname, name), root = resolve(from);
const SIZES = [[1440, 900], [1024, 768], [390, 844]].filter(([w]) => !onlyWidth || onlyWidth === 'all' || String(w) === onlyWidth);

/* ---------- the built site, served from this script ---------- */

const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.woff2': 'font/woff2', '.json': 'application/json' };
const server = createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  let file = join(root, path), code = 200;
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
  if (!existsSync(file)) { file = join(root, '404.html'); code = 404; }
  res.writeHead(code, { 'content-type': types[extname(file)] ?? 'application/octet-stream' }).end(readFileSync(file));
});
await new Promise((done) => server.listen(0, done));
const origin = `http://localhost:${server.address().port}`;

const pages = readdirSync(root, { recursive: true }).map((f) => `/${f.replaceAll('\\', '/')}`).filter((f) => f.endsWith('/index.html')).map((f) => f.slice(0, -10)).sort();
pages.push('/nothing-here/');
const wanted = pages.filter((p) => !onlyPage || p === onlyPage), slug = (p) => p.replace(/^\/|\/$/g, '').replaceAll('/', '--') || 'home';

/* ---------- in the page ---------- */

/** Where to stop: the middle of each step, and each section (its top and its end when it is taller than the screen). */
function stops() {
  const list = [], most = document.documentElement.scrollHeight - innerHeight, add = (name, y) => list.push({ name, y: Math.round(Math.min(most, Math.max(0, y))) });
  const seen = {};
  for (const el of [...document.querySelectorAll('main > section, main > article, body > footer')]) {
    const r = el.getBoundingClientRect(), top = r.top + scrollY, base = (el.className || el.tagName).toString().toLowerCase().trim().replace(/\s*astro-\S+/g, '').replace(/\s+/g, '-') || el.tagName.toLowerCase();
    seen[base] = (seen[base] ?? 0) + 1;
    const key = seen[base] > 1 ? `${base}-${seen[base]}` : base, steps = [...el.querySelectorAll('[data-steps] > [data-cue]')];
    if (steps.length) steps.forEach((s, i) => { const b = (s.firstElementChild ?? s).getBoundingClientRect(), e = (s.lastElementChild ?? s).getBoundingClientRect(); add(`${key}-step${i + 1}`, i ? scrollY + (b.top + e.bottom) / 2 - innerHeight / 2 : top); });
    else if (r.height <= innerHeight * 1.25) add(key, top + r.height / 2 - innerHeight / 2);
    else { add(`${key}-top`, top - 60); if (r.height > innerHeight * 2.1) add(`${key}-middle`, top + r.height / 2 - innerHeight / 2); add(`${key}-end`, top + r.height - innerHeight); }
  }
  return list;
}

/** Every piece of text: what it says, where it is in its section, and how it looks. */
function layout() {
  const round = (v) => Math.round(v * 2) / 2;
  return [...document.querySelectorAll('body *')].filter((e) => !e.closest('script,style,template,[data-loader],[hidden],.skip') && (e.matches('input,textarea,select,img,.mark,section,article,footer,header') || [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()))).map((e) => {
    const home = e.closest('main > *, body > footer, body > header') ?? document.body, a = home.getBoundingClientRect(), r = e.getBoundingClientRect(), s = getComputedStyle(e);
    const own = [...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).join(' ').trim();
    return { in: (home.className || home.tagName).toString().replace(/\s*astro-\S+/g, '').toLowerCase(), tag: e.tagName.toLowerCase(), text: own || undefined, label: e.getAttribute('aria-label') ?? undefined, box: e === home ? [0, 0, round(r.width), round(r.height)] : [round(r.left - a.left), round(r.top - a.top), round(r.width), round(r.height)], font: `${s.fontFamily.split(',')[0]} ${s.fontSize}/${s.lineHeight} ${s.fontWeight} ${s.letterSpacing}`, color: `${s.color} on ${s.backgroundColor}` };
  });
}

/* ---------- the pictures ---------- */

const browser = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const problems = [];
async function open(size, path, reduce) {
  const [width, height] = size, touch = width < 600;
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, isMobile: touch, hasTouch: touch, reducedMotion: reduce ? 'reduce' : 'no-preference' });
  const page = await context.newPage(), note = (text) => { if (!(path === '/nothing-here/' && text.includes('404'))) problems.push(`${width} ${path} ${reduce ? 'reduced ' : ''}${text}`); };
  page.on('pageerror', (e) => note(e.message));
  page.on('console', (m) => { if (m.type() === 'error') note(m.text().slice(0, 200)); });
  return { context, page };
}
const shot = (page, file, more = {}) => page.screenshot({ path: file, type: 'jpeg', quality: 72, ...more });

async function photograph(size, path) {
  const [width, height] = size, folder = join(out, String(width), slug(path));
  mkdirSync(folder, { recursive: true });
  const { context, page } = await open(size, path, false);
  if (path === '/') {
    // The loader is gone in a moment, so it is caught with the characters' files held back.
    await page.route('**/{models,characters}/*', async (route) => { await new Promise((r) => setTimeout(r, 1500)); await route.continue(); });
    await page.goto(origin + path, { waitUntil: 'commit' });
    await page.waitForSelector('[data-loader-count]');
    await page.waitForTimeout(900);
    await shot(page, join(folder, '00-loader.jpg'));
  } else await page.goto(origin + path);
  // Since v2.1 the loader asks how to enter.
  if (path === '/') {
    await page.waitForFunction(() => !document.documentElement.classList.contains('loading') || document.querySelector('[data-enter]:not([hidden])'), null, { timeout: 30000 });
    const muted = page.locator('[data-enter-with="muted"]');
    if (await page.evaluate(() => document.documentElement.classList.contains('loading'))) { await muted.waitFor(); await page.waitForTimeout(900); await shot(page, join(folder, '00-loader-choice.jpg')); await muted.click(); }
  }
  await page.waitForFunction(() => document.documentElement.classList.contains('stage-on') && !document.documentElement.classList.contains('loading'), null, { timeout: 30000 });
  await page.waitForTimeout(4200);
  const list = await page.evaluate(stops);
  for (const [i, { name: part, y }] of list.entries()) {
    const now = await page.evaluate(() => scrollY), n = Math.max(1, Math.ceil(Math.abs(y - now) / (height * 0.12)));
    for (let k = 1; k <= n; k++) { await page.evaluate((v) => scrollTo(0, v), now + ((y - now) * k) / n); await page.waitForTimeout(30); }
    await page.waitForTimeout(1800);
    await shot(page, join(folder, `${String(i + 1).padStart(2, '0')}-${part}.jpg`));
  }
  if (path === '/') {
    await page.evaluate(() => scrollTo(0, 0));
    await page.waitForTimeout(1200);
    const menu = page.locator('[data-menu-button]');
    if (await menu.isVisible()) await menu.click(); else await page.locator('[data-drop-button]').first().click();
    await page.waitForTimeout(1200);
    await shot(page, join(folder, '99-menu.jpg'));
  }
  await context.close();
  return list.length;
}

const sheets = {};
async function still(size, path) {
  const [width] = size, folder = join(out, 'reduced', String(width));
  mkdirSync(folder, { recursive: true });
  const { context, page } = await open(size, path, true);
  await page.goto(origin + path);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(400);
  (sheets[width] ??= {})[path] = await page.evaluate(layout);
  await page.evaluate(() => document.querySelectorAll('img[loading=lazy]').forEach((i) => { i.loading = 'eager'; }));
  await page.waitForTimeout(500);
  await shot(page, join(folder, `${slug(path)}.jpg`), { fullPage: true });
  await context.close();
}

// The widths run next to each other. More at once would slow the animation down and change the pictures.
await Promise.all(SIZES.map(async (size) => {
  for (const path of wanted) {
    await still(size, path);
    if (process.env.LAYOUT) continue;
    const n = await photograph(size, path).catch((error) => { problems.push(`${size[0]} ${path} ${error.message.split('\n')[0]}`); return 0; });
    console.log(`${size[0]} ${path} ${n} pictures`);
  }
}));
mkdirSync(join(out, 'layout'), { recursive: true });
for (const [width, sheet] of Object.entries(sheets)) {
  const file = join(out, 'layout', `${width}.json`), old = onlyPage && existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {};
  const text = Object.entries({ ...old, ...sheet }).map(([path, rows]) => `${JSON.stringify(path)}: [\n${rows.map((r) => JSON.stringify(r)).join(',\n')}\n]`).join(',\n');
  writeFileSync(file, `{\n${text}\n}\n`);
}
console.log(problems.length ? `PROBLEMS\n${[...new Set(problems)].join('\n')}` : 'No errors on any page.');
await browser.close();
server.close();
