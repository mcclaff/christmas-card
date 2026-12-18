// Check built cards in headless Chrome before you share them.
//   node check.mjs <site folder> [path ...] [--shots DIR] [--og path=seconds ...]
// For each card page, on a laptop and a phone screen, it checks:
//   no script errors; the card fits the first screen; the YouTube player box is at
//   least 200 x 200 and starts below the fold; every tap action runs; the frame rate.
// --shots DIR saves a screenshot of each page. --og path=SECONDS saves <site>/<path>/og.jpg,
// a 1200 x 630 share image of the card at that point in the song.
// Pages run with ?demo, so nothing loads from YouTube. Needs Playwright (npm i -D playwright).
import { createRequire } from 'node:module';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const args = process.argv.slice(2);
const flag = (name) => { const out = []; for (let i = 0; i < args.length; i++) if (args[i] === name) out.push(args[i + 1]); return out; };
const shots = flag('--shots')[0];
const ogs = flag('--og').map((s) => s.split('='));
const plain = args.filter((a, i) => !a.startsWith('--') && !(i && args[i - 1].startsWith('--')));
const root = path.resolve(plain[0] || '.');
let pages = plain.slice(1);
if (!pages.length) pages = fs.readdirSync(root).filter((d) => fs.existsSync(path.join(root, d, 'index.html')));

const types = { '.html': 'text/html', '.js': 'text/javascript', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.zip': 'application/zip' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  let f = path.join(root, p);
  if (!f.startsWith(root)) { res.writeHead(403); return res.end(); }
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
  if (!fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
});
await new Promise((ok) => server.listen(0, ok));
const base = `http://localhost:${server.address().port}`;

const screens = { laptop: { width: 1280, height: 800 }, phone: { width: 390, height: 844, isMobile: true, hasTouch: true } };
const browser = await chromium.launch();
let failed = 0;
for (const p of pages) {
  for (const [name, vp] of Object.entries(screens)) {
    const { isMobile, hasTouch, ...viewport } = vp;
    const ctx = await browser.newContext({ viewport, isMobile, hasTouch, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(m.text()); });
    // Nothing from YouTube in a check: the page runs on its own clock.
    await page.route(/youtube\.com|ytimg\.com|googlevideo\.com/, (r) => r.abort());
    await page.goto(`${base}/${p}/?demo=12`, { waitUntil: 'load' });
    await page.waitForTimeout(1200);
    const r = await page.evaluate(async () => {
      const out = {};
      const card = document.querySelector('#card, #scene');
      const b = card && card.getBoundingClientRect();
      out.cardFits = !!b && b.top >= -1 && b.bottom <= innerHeight + 1 && b.width > 200;
      const pl = document.getElementById('player');
      if (pl) {
        pl.hidden = false;
        const q = pl.getBoundingClientRect();
        out.player = { w: Math.round(q.width), h: Math.round(q.height), top: Math.round(q.top + scrollY), fold: innerHeight };
      }
      const taps = [...document.querySelectorAll('[data-tap]')].map((e) => e.getAttribute('data-tap'));
      out.taps = [...new Set(taps)];
      return out;
    });
    // Run every tap action with a real click on its target
    let tapped = 0;
    for (const id of r.taps) {
      const box = await page.locator(`[data-tap="${id}"]`).first().boundingBox();
      if (!box || box.width < 2) continue;
      await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
      tapped++;
      await page.waitForTimeout(150);
    }
    const fps = await page.evaluate(() => new Promise((ok) => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 < 2000) requestAnimationFrame(f); else ok(Math.round(n / 2)); }; requestAnimationFrame(f); }));
    const bad = [];
    if (errors.length) bad.push(`errors: ${[...new Set(errors)].join(' | ')}`);
    if (!r.cardFits) bad.push('the card does not fit the first screen');
    if (r.player && (r.player.w < 200 || r.player.h < 200)) bad.push(`the player is ${r.player.w} x ${r.player.h}, under 200 x 200`);
    if (r.player && r.player.top < r.player.fold) bad.push('the player is above the fold');
    if (fps < 50) bad.push(`${fps} fps`);
    console.log(`${bad.length ? 'FAIL' : 'ok  '} ${p} (${name}): ${tapped}/${r.taps.length} taps, ${fps} fps${r.player ? `, player ${r.player.w}x${r.player.h} at ${r.player.top}px` : ''}${bad.length ? '\n     ' + bad.join('\n     ') : ''}`);
    if (bad.length) failed++;
    if (shots) { fs.mkdirSync(shots, { recursive: true }); await page.evaluate(() => scrollTo(0, 0)); await page.screenshot({ path: path.join(shots, `${p}-${name}.png`) }); }
    await ctx.close();
  }
}
for (const [p, at] of ogs) {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  await page.route(/youtube\.com|ytimg\.com|googlevideo\.com/, (r) => r.abort());
  await page.goto(`${base}/${p}/?at=${at}`);
  await page.addStyleTag({ content: '#hint{visibility:hidden} .stage>.bar{display:none}' });
  await page.waitForTimeout(1500);
  const file = path.join(root, p, 'og.jpg');
  await page.screenshot({ path: file, type: 'jpeg', quality: 86 });
  console.log('saved', file);
  await page.close();
}
await browser.close();
server.close();
process.exit(failed ? 1 : 0);
