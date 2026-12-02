/**
 * Lets an agent check its screens without a person looking: opens a running app in
 * headless Chromium, clicks through to each screen, and writes PNGs. With references it
 * writes reference-beside-build sheets; with --audit it lists every control problem, every
 * word a container cuts, and every WCAG AA violation. One call covers every screen at every size.
 *
 *   bun run snap -- --url http://localhost:8082 --click Controls --theme dark
 *
 *   node scripts/snap.mjs --url http://localhost:8090 --dir shots --audit \
 *     --size 390x780 --size 1440x960 \
 *     --screen "home" --screen "product = SHELL/07 PARKA, €240" --screen "bag = Bag, 2 items" \
 *     --ref "home@390=ref/home-top.png+ref/home-scrolled.png" --ref "home@1440=ref/home-desktop.png"
 *
 * --screen "name = A > B" opens the start URL and clicks A then B, each matched by
 * accessible name (button, link, tab, radio, checkbox), falling back to visible text.
 * --ref "screen@width=a.png+b.png" stacks the images, scales them to that width and writes
 * `<screen>-<width>-compare.png`: reference left, build right, cropped to the same height.
 * Start the app first. Without --screen it behaves as before: one --click path, one PNG.
 */
import AxeBuilder from '@axe-core/playwright';
import { chromium } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { INTERACTIVE, audit, clippedText, focusWalk } from './control-audit.mjs';

const { values } = parseArgs({
  options: {
    url: { type: 'string', default: 'http://localhost:8082' },
    click: { type: 'string', multiple: true, default: [] },
    theme: { type: 'string', default: 'light' },
    width: { type: 'string', default: '390' },
    height: { type: 'string', default: '844' },
    // Outside the repo, so a screenshot is never committed by accident.
    out: { type: 'string', default: join(tmpdir(), 'whileui-snap.png') },
    screen: { type: 'string', multiple: true, default: [] },
    size: { type: 'string', multiple: true, default: [] },
    ref: { type: 'string', multiple: true, default: [] },
    dir: { type: 'string', default: join(tmpdir(), 'whileui-snap') },
    audit: { type: 'boolean', default: false },
    tree: { type: 'boolean', default: false },
    full: { type: 'boolean', default: false },
  },
});

const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
const batch = values.screen.length > 0;
const sizes = (values.size.length ? values.size : [`${values.width}x${values.height}`]).map((s) => {
  const [w, h] = s.split('x').map(Number);
  return { w, h };
});
const screens = batch
  ? values.screen.map((s) => {
      const [name, path = ''] = s.split('=').map((p) => p.trim());
      return { name, clicks: path ? path.split('>').map((c) => c.trim()) : [] };
    })
  : [{ name: 'snap', clicks: values.click }];
const refs = new Map(
  values.ref.map((r) => {
    const [key, files] = r.split('=');
    return [key.trim(), files.split('+').map((f) => resolve(f.trim()))];
  })
);

const browser = await chromium.launch();

async function open(size) {
  // Axe needs a page in its own context.
  const context = await browser.newContext({
    viewport: { width: size.w, height: size.h },
    colorScheme: values.theme === 'dark' ? 'dark' : 'light',
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
  await page.goto(values.url, { waitUntil: 'networkidle' });
  // A React Native Web app paints after its JS boots: wait for text, then for its fonts.
  await page.waitForFunction(() => document.body.innerText.trim().length > 0, null, {
    timeout: 30_000,
  });
  await page.evaluate(() => document.fonts.ready);
  return { page, errors };
}

async function clickPath(page, clicks) {
  for (const name of clicks) {
    const exact = ['button', 'link', 'tab', 'radio', 'checkbox']
      .map((role) => page.getByRole(role, { name, exact: true }))
      .reduce((a, b) => a.or(b));
    // Wait for the control: a splash or a transition may still be covering it. Only when
    // nothing with that accessible name appears does visible text count.
    try {
      await exact.first().click({ timeout: 8_000 });
    } catch {
      await page.getByText(name).first().click();
    }
    await page.waitForTimeout(600);
  }
}

const dataUrl = (file) =>
  `data:image/${extname(file).slice(1) === 'jpg' ? 'jpeg' : extname(file).slice(1)};base64,${readFileSync(file).toString('base64')}`;

/** Reference and build side by side, rendered by the browser so no image library is needed. */
async function compareSheet(refFiles, buildPng, width, out) {
  const page = await browser.newPage({ viewport: { width: width * 2 + 48, height: 400 } });
  const refs = refFiles
    .map((f) => `<img src="${dataUrl(f)}" style="display:block;width:${width}px">`)
    .join('');
  await page.setContent(`<body style="margin:0;background:#fff;font:600 14px monospace">
    <div style="display:flex;gap:16px;padding:16px;align-items:flex-start">
      <div><div style="margin:0 0 6px">REFERENCE</div><div id="ref" style="width:${width}px">${refs}</div></div>
      <div><div style="margin:0 0 6px">BUILD</div><div id="build" style="width:${width}px;overflow:hidden">
        <img src="data:image/png;base64,${buildPng.toString('base64')}" style="display:block;width:${width}px"></div></div>
    </div></body>`);
  await page.evaluate(async () => {
    await Promise.all(Array.from(document.images).map((i) => i.decode()));
    const h = document.getElementById('ref').getBoundingClientRect().height;
    document.getElementById('build').style.height = `${h}px`;
  });
  await page.screenshot({ path: out, fullPage: true });
  await page.close();
}

async function runAudit(page) {
  await page.waitForTimeout(400);
  const scope = (await page.locator('[role="dialog"]').count()) ? '[role="dialog"]' : undefined;
  const found = await page.evaluate(audit, { selector: INTERACTIVE, scope });
  for (const cut of await page.evaluate(clippedText, { scope })) found.push(`clipped ${cut}`);
  await page.evaluate(() => document.activeElement?.blur());
  found.push(...(await focusWalk(page)));
  const axe = new AxeBuilder({ page }).withTags(WCAG);
  if (scope) axe.include(scope);
  const { violations } = await axe.analyze();
  for (const v of violations) {
    const where = v.nodes
      .slice(0, 3)
      .map((n) => n.target.join(' '))
      .join(' | ');
    found.push(`axe ${v.id} (${v.nodes.length}): ${v.help} — ${where}`);
  }
  return found;
}

let problems = 0;
try {
  if (batch) mkdirSync(values.dir, { recursive: true });
  for (const size of sizes) {
    for (const screen of screens) {
      const { page, errors } = await open(size);
      const label = batch ? `${screen.name} @ ${size.w}x${size.h}` : values.out;
      try {
        await clickPath(page, screen.clicks);
        const key = `${screen.name}@${size.w}`;
        const out = batch ? join(values.dir, `${screen.name}-${size.w}.png`) : values.out;
        const png = await page.screenshot({ path: out, fullPage: values.full || refs.has(key) });
        console.log(`\n== ${label}\nscreenshot: ${out}`);
        if (refs.has(key)) {
          const sheet = join(values.dir, `${screen.name}-${size.w}-compare.png`);
          await compareSheet(refs.get(key), png, size.w, sheet);
          console.log(`compare:    ${sheet}`);
        }
        if (!batch || values.tree) console.log(`\n${await page.locator('body').ariaSnapshot()}`);
        if (values.audit) {
          const found = await runAudit(page);
          problems += found.length;
          console.log(found.length ? `audit:\n  ${found.join('\n  ')}` : 'audit: clean');
        }
        console.log(
          errors.length ? `console errors:\n  ${errors.join('\n  ')}` : 'console errors: none'
        );
        problems += errors.length;
      } catch (error) {
        problems += 1;
        console.log(`\n== ${label}\nFAILED: ${error.message.split('\n')[0]}`);
      } finally {
        await page.context().close();
      }
    }
  }
  if (batch)
    console.log(
      `\n${problems ? `${problems} problem(s)` : 'no problems'} across ${screens.length * sizes.length} screen(s)`
    );
} finally {
  await browser.close();
}
