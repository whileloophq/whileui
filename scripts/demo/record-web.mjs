/**
 * Records the README's web catalog clip: a Select, then three looks. Not a test.
 *
 *   (cd apps/showcase/catalog && bun run build:web && bun run serve:web)   # port 8083
 *   node scripts/demo/record-web.mjs [out-dir]
 *   node scripts/demo/encode.mjs <out-dir>/<video>.webm docs/assets/demo-catalog-web.webp
 *
 * Pauses are for the viewer: each look stays on screen long enough to read.
 */
import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';

const BASE = process.env.DEMO_URL ?? 'http://localhost:8083';
const OUT = process.argv[2] ?? '.experiments/demo';
const SIZE = { width: 1280, height: 800 };

mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: SIZE,
  deviceScaleFactor: 1,
  recordVideo: { dir: OUT, size: SIZE },
});
const page = await context.newPage();
const pause = (ms) => page.waitForTimeout(ms);

await page.goto(BASE);
await page.getByRole('button', { name: 'Publish', exact: true }).first().waitFor();
await page.getByRole('button', { name: 'Controls', exact: true }).first().click();
const trigger = page.getByText('Choose a language');
await trigger.scrollIntoViewIfNeeded();
await page.mouse.wheel(0, 120);
await pause(1200);

// On the web a Select opens as a popover beside its trigger, with keyboard support.
await trigger.click();
await pause(1200);
await page.getByRole('option', { name: 'Español' }).hover();
await pause(700);
await page.getByRole('option', { name: 'Español' }).click();
await pause(1200);

// The same controls in three more looks.
for (const look of ['Dusk', 'Atelier', 'Tungsten']) {
  await page.getByRole('button', { name: 'Choose a look' }).click();
  await page.getByRole('button', { name: new RegExp(`^${look}\\b`) }).click();
  await page.getByRole('dialog').waitFor({ state: 'detached' });
  await pause(1800);
}

const video = page.video();
await context.close();
await browser.close();
console.log(await video.path());
