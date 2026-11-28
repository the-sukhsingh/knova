// Records the running Knova app (simulated traffic) for the film.
// Viewport 1280x720 recorded, then upscaled (lanczos) to 1920x1080 so UI text is 1.5x larger on screen.
// usage: node capture/capture.mjs [clipId,clipId]
import {chromium} from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import {execSync} from 'node:child_process';
import {startSimServer} from '../../scripts/dev-sim.mjs';

const RAW = 'capture/raw', OUT = 'public/clips';
for (const d of [RAW, OUT]) fs.mkdirSync(d, {recursive: true});
const only = process.argv[2] ? new Set(process.argv[2].split(',')) : null;
const marks = fs.existsSync(`${RAW}/marks.json`) ? JSON.parse(fs.readFileSync(`${RAW}/marks.json`, 'utf8')) : {};
const sleep = ms => new Promise(r => setTimeout(r, ms));
const W = 1280, H = 720, DSF = 1.5;

const {server, url: APP} = await startSimServer({port: 3100, root: path.resolve('..')});

// Cursor overlay, no dev tools, and the public domain wherever a URL shows in the page.
const INIT = `
(() => {
  try { localStorage.setItem('tensorium_theme', 'light'); } catch {}
  const setup = () => {
    const st = document.createElement('style');
    st.textContent = '.tsqd-parent-container,[data-tanstack-devtools],#tanstack-devtools{display:none!important} html{scroll-behavior:auto!important} ::-webkit-scrollbar{width:0;height:0}';
    document.head.appendChild(st);
    const c = document.createElement('div');
    c.innerHTML = '<svg width="22" height="22" viewBox="0 0 24 24" style="filter:drop-shadow(0 2px 3px rgba(0,0,0,.3))"><path d="M4 2l15 9-6.6 1.6L9.6 19z" fill="#202820" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>';
    c.style.cssText = 'position:fixed;left:900px;top:520px;z-index:2147483647;pointer-events:none;transform-origin:4px 3px;margin:-3px 0 0 -2px;transition:transform .12s';
    document.documentElement.appendChild(c);
    const fix = n => { if (n.nodeType === 3 && /localhost:\\d+/.test(n.nodeValue)) n.nodeValue = n.nodeValue.replace(/https?:\\/\\/localhost:\\d+/g, 'https://knova.sukhjitsingh.tech').replace(/localhost:\\d+/g, 'knova.sukhjitsingh.tech'); };
    const walk = r => { const w = document.createTreeWalker(r, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) fix(n); };
    new MutationObserver(() => walk(document.body)).observe(document.documentElement, {subtree: true, childList: true, characterData: true}); walk(document.body);
    addEventListener('mousemove', e => { c.style.left = e.clientX + 'px'; c.style.top = e.clientY + 'px'; }, true);
    addEventListener('mousedown', () => c.style.transform = 'scale(.85)', true);
    addEventListener('mouseup', () => c.style.transform = 'scale(1)', true);
  };
  if (document.readyState !== 'loading') setup(); else addEventListener('DOMContentLoaded', setup);
})();`;

async function glide(page, x, y, steps = 28) { await page.mouse.move(x, y, {steps}); }
async function moveTo(page, loc, {steps = 28, dx = 0, dy = 0} = {}) {
  const el = loc.first();
  await el.scrollIntoViewIfNeeded().catch(() => {});
  const b = await el.boundingBox();
  if (b) await glide(page, b.x + b.width / 2 + dx, b.y + b.height / 2 + dy, steps);
}
async function click(page, loc, o) { await moveTo(page, loc, o); await sleep(200); await loc.first().click(); }
/** Smooth scroll of the main scroller (window or the biggest overflow container under the cursor). */
async function scrollBy(page, dy, ms = 1800, selector = null) {
  await page.evaluate(async ([delta, dur, sel]) => {
    const pick = () => {
      if (sel) return document.querySelector(sel);
      const cands = [document.scrollingElement, ...document.querySelectorAll('main, [class*="overflow-y-auto"]')].filter(e => e && e.scrollHeight > e.clientHeight + 4);
      return cands.sort((a, b) => b.scrollHeight - a.scrollHeight)[0] || document.scrollingElement;
    };
    const el = pick(), s = el.scrollTop, t0 = performance.now();
    await new Promise(res => { const f = n => { const k = Math.min(1, (n - t0) / dur), e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; el.scrollTop = s + delta * e; k < 1 ? requestAnimationFrame(f) : res(); }; requestAnimationFrame(f); });
  }, [dy, ms, selector]);
}
async function scrollToEl(page, loc, offset = 120, ms = 1800) {
  const y = await loc.first().evaluate((el, off) => el.getBoundingClientRect().top - off, offset);
  await scrollBy(page, y, ms);
}
async function typeSlow(page, text, delay = 32) { await page.keyboard.type(text, {delay}); }

const browser = await chromium.launch({channel: 'chrome'});
// Warm every route once: the dev server compiles on first request.
{
  const ctx = await browser.newContext({viewport: {width: W, height: H}});
  for (const u of ['/', '/lessons/advanced-microprocessor', '/lessons/architecture-and-registers', '/admin', '/admin?view=experiments', '/admin?view=rollout']) {
    const p = await ctx.newPage(); const t = Date.now(); await p.goto(APP + u, {waitUntil: 'load', timeout: 240000}).catch(e => console.warn('warm', u, e.message)); console.log('warmed', u, ((Date.now() - t) / 1000).toFixed(1) + 's'); await sleep(1500); await p.close();
  }
  await ctx.close();
}

async function clip(id, fn) {
  if (only && !only.has(id)) return;
  console.log('recording', id);
  const ctx = await browser.newContext({
    viewport: {width: W, height: H},
    recordVideo: {dir: `${RAW}/${id}`, size: {width: W, height: H}},
  });
  await ctx.addInitScript(INIT);
  const page = await ctx.newPage();
  page.setDefaultTimeout(10000);
  const t0 = Date.now();
  await page.mouse.move(1000, 560);
  const mark = () => { marks[id] = +((Date.now() - t0) / 1000).toFixed(2); };
  try { await fn(page, mark); } catch (e) { console.warn(`[${id}]`, e.message.split('\n')[0]); }
  const video = page.video();
  await ctx.close();
  const raw = `${RAW}/${id}.webm`;
  await video.saveAs(raw);
  const out = `${OUT}/${id}.webm`;
  execSync(`ffmpeg -y -v error -ss ${marks[id] ?? 0} -i "${raw}" -an -r 30 -vf scale=1920:1080:flags=lanczos -c:v libvpx-vp9 -crf 22 -b:v 0 -g 10 -pix_fmt yuv420p -deadline good -cpu-used 4 "${out}"`);
  const dur = parseFloat(execSync(`ffprobe -v error -show_entries format=duration -of csv=p=0 "${out}"`, {encoding: 'utf8'}));
  marks[id + '_dur'] = +dur.toFixed(2);
  fs.writeFileSync(`${RAW}/marks.json`, JSON.stringify(marks, null, 2));
  console.log(`  ${id}: ${dur.toFixed(1)}s`);
}
const ready = async (page, text) => { await page.getByText(text).first().waitFor({timeout: 60000}); await sleep(1500); };

// ───────────── reader side ─────────────
await clip('k_home', async (p, mark) => {
  await p.goto(`${APP}/`, {waitUntil: 'domcontentloaded'});
  await ready(p, 'Course notes that get');
  await sleep(600); mark();
  await sleep(2600);
  await moveTo(p, p.getByText('Start reading').first(), {steps: 36});
  await sleep(900);
  await scrollBy(p, 560, 2400);
  await sleep(1600);
  await scrollToEl(p, p.locator('#library'), 40, 2200);
  await sleep(1000);
  await moveTo(p, p.getByRole('heading', {name: 'Advanced Microprocessor'}).first(), {steps: 36});
  await sleep(1800);
});

await clip('k_course', async (p, mark) => {
  await p.goto(`${APP}/#library`, {waitUntil: 'domcontentloaded'});
  await ready(p, 'The library');
  await scrollToEl(p, p.locator('#library'), 40, 10);
  await sleep(500); mark();
  await sleep(800);
  await click(p, p.getByRole('heading', {name: 'Advanced Microprocessor'}).first(), {steps: 30});
  await p.waitForURL('**/lessons/advanced-microprocessor', {timeout: 60000});
  await ready(p, 'chapters complete');
  await sleep(2200);
  await scrollToEl(p, p.getByText('Full curriculum'), 90, 2400);
  await sleep(1200);
  await moveTo(p, p.getByText('8085 Architecture, Functional Blocks & Registers').first(), {steps: 32});
  await sleep(1400);
});

await clip('k_chapter', async (p, mark) => {
  await p.goto(`${APP}/lessons/architecture-and-registers`, {waitUntil: 'domcontentloaded'});
  await ready(p, 'Community improvement');
  await sleep(500); mark();
  await sleep(2600);
  await scrollBy(p, 260, 2200);
  await sleep(1800);
});

await clip('k_community', async (p, mark) => {
  await p.goto(`${APP}/lessons/architecture-and-registers`, {waitUntil: 'domcontentloaded'});
  await ready(p, 'Community improvement');
  await scrollToEl(p, p.locator('.community-edit').first(), 160, 10);
  await sleep(500); mark();
  await sleep(1400);
  await click(p, p.getByRole('button', {name: 'Show original'}).first(), {steps: 30});
  await sleep(2200);
  await click(p, p.getByRole('button', {name: 'Show improvement'}).first(), {steps: 18});
  await sleep(1600);
  await click(p, p.locator('.community-edit').first().getByRole('button', {name: 'Yes'}), {steps: 26});
  await sleep(2400);
});

await clip('k_check', async (p, mark) => {
  await p.goto(`${APP}/lessons/architecture-and-registers`, {waitUntil: 'domcontentloaded'});
  await ready(p, 'Community improvement');
  const form = p.locator('form').filter({hasText: 'Check answer'}).first();
  await scrollToEl(p, form, 70, 10);
  await sleep(500); mark();
  await sleep(1400);
  const options = form.locator('label');
  await click(p, options.filter({hasText: 'stored in memory location'}).first(), {steps: 30});
  await sleep(700);
  await click(p, form.getByRole('button', {name: 'Check answer'}), {steps: 24});
  await sleep(2600);
});

await clip('k_edit', async (p, mark) => {
  await p.goto(`${APP}/lessons/architecture-and-registers`, {waitUntil: 'domcontentloaded'});
  await ready(p, 'Community improvement');
  await sleep(500); mark();
  await sleep(800);
  await click(p, p.getByRole('button', {name: 'Edit components'}).first(), {steps: 34});
  await sleep(900);
  const para = p.locator('[data-edit-key]').filter({hasText: 'five principal functional units'}).first();
  await scrollToEl(p, para, 150, 1600);
  await sleep(500);
  await moveTo(p, para, {steps: 30, dx: -120});
  await sleep(900);
  await para.click({position: {x: 80, y: 12}});
  await sleep(900);
  const ta = p.locator('.component-inline-editor textarea').first();
  await ta.click();
  await p.keyboard.press('Control+A');
  await typeSlow(p, 'Inside the 8085 there are five main units, and they all talk over one shared 8-bit data bus. Think of the bus as the hallway every unit uses to pass data.', 26);
  await sleep(700);
  await click(p, p.locator('.component-btn-done').first(), {steps: 26});
  await sleep(2600);
});

await clip('k_bottom', async (p, mark) => {
  await p.goto(`${APP}/lessons/architecture-and-registers`, {waitUntil: 'domcontentloaded'});
  await ready(p, 'Community improvement');
  await scrollToEl(p, p.getByText('Was this chapter useful?'), 260, 10);
  await sleep(500); mark();
  await sleep(1200);
  await click(p, p.getByRole('button', {name: /^Yes$/}).last(), {steps: 30});
  await sleep(1100);
  await click(p, p.getByRole('button', {name: /^Star/}).first(), {steps: 24});
  await sleep(1100);
  await click(p, p.getByRole('button', {name: 'Mark as read'}).first(), {steps: 24});
  await sleep(1000);
  await moveTo(p, p.getByText('Next chapter').first(), {steps: 30});
  await sleep(1600);
});

// ───────────── admin side ─────────────
await clip('a_patches', async (p, mark) => {
  await p.goto(`${APP}/admin`, {waitUntil: 'domcontentloaded'});
  await ready(p, 'Needs review');
  await sleep(500); mark();
  await sleep(1600);
  await click(p, p.getByRole('tab', {name: /^All/}).first(), {steps: 30});
  await sleep(900);
  await click(p, p.getByRole('combobox', {name: 'Date'}).first(), {steps: 26});
  await sleep(700);
  await click(p, p.getByRole('option', {name: 'Last 24 hours'}).first(), {steps: 16});
  await sleep(1200);
  await click(p, p.getByRole('tab', {name: /^Needs review/}).first(), {steps: 26});
  await sleep(1200);
  await click(p, p.locator('ul[aria-label="Patch list"] li button').nth(1), {steps: 26});
  await sleep(1800);
});

await clip('a_diff', async (p, mark) => {
  await p.goto(`${APP}/admin`, {waitUntil: 'domcontentloaded'});
  await ready(p, 'Needs review');
  await click(p, p.locator('ul[aria-label="Patch list"] li button').nth(1), {steps: 4});
  await sleep(800); mark();
  await sleep(1800);
  await click(p, p.getByRole('radio', {name: 'Source diff'}).first(), {steps: 30});
  await sleep(2200);
  await click(p, p.getByRole('radio', {name: 'Unified'}).first(), {steps: 22});
  await sleep(2200);
  await click(p, p.getByRole('radio', {name: 'Preview'}).first(), {steps: 22});
  await sleep(800);
});

await clip('a_rollout', async (p, mark) => {
  await p.goto(`${APP}/admin`, {waitUntil: 'domcontentloaded'});
  await ready(p, 'Needs review');
  await click(p, p.getByRole('tab', {name: /^In trial/}).first(), {steps: 4});
  await sleep(600);
  await click(p, p.locator('ul[aria-label="Patch list"] li button').nth(2), {steps: 4});
  await sleep(800); mark();
  await sleep(1400);
  const manual = p.getByRole('radio', {name: 'Manual'}).first();
  await click(p, manual, {steps: 30});
  await sleep(900);
  await p.getByText('Audience percentage').first().waitFor({state: 'attached', timeout: 5000}).catch(() => console.warn('manual not active'));
  await click(p, p.getByRole('button', {name: '50%', exact: true}).first(), {steps: 22});
  await sleep(900);
  await click(p, p.getByRole('button', {name: 'Save rollout'}).first(), {steps: 22});
  await sleep(2400);
});

await clip('a_experiment', async (p, mark) => {
  await p.goto(`${APP}/admin?view=experiments`, {waitUntil: 'domcontentloaded'});
  await ready(p, 'Chance to win');
  await sleep(500); mark();
  await sleep(2400);
  await scrollBy(p, 360, 2600);
  await sleep(1400);
  await moveTo(p, p.getByText('97%').first(), {steps: 30});
  await sleep(1400);
  await scrollBy(p, 420, 2200);
  await sleep(1600);
});

await clip('a_ship', async (p, mark) => {
  await p.goto(`${APP}/admin?view=experiments`, {waitUntil: 'domcontentloaded'});
  await ready(p, 'Chance to win');
  const btn = p.getByRole('button', {name: 'Roll out the rewrite to everyone'}).first();
  await scrollToEl(p, btn, 420, 10);
  await sleep(500); mark();
  await sleep(1000);
  await click(p, btn, {steps: 32});
  await p.getByText('The rewrite is live for every reader').first().waitFor({timeout: 20000}).catch(() => {});
  await sleep(1600);
  await click(p, p.getByRole('button', {name: 'Patches'}).first(), {steps: 30});
  await sleep(600);
  await click(p, p.getByRole('tab', {name: /^Published/}).first(), {steps: 26});
  await sleep(1800);
});

await clip('a_settings', async (p, mark) => {
  await p.goto(`${APP}/admin?view=rollout`, {waitUntil: 'domcontentloaded'});
  await ready(p, 'Autonomous mode');
  await sleep(500); mark();
  await sleep(1600);
  await click(p, p.getByRole('switch', {name: 'Autonomous mode'}).first(), {steps: 32});
  await sleep(1400);
  await scrollBy(p, 520, 2400);
  await sleep(1800);
  await click(p, p.getByRole('button', {name: 'Collapse sidebar'}).first(), {steps: 30});
  await sleep(1600);
});

await browser.close().catch(() => {});
await server.close();
console.log('done');
process.exit(0);
