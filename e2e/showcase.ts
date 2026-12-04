import type { Page } from '@playwright/test';

/** Every category in the showcase's sidebar, in the order it renders them. */
export const CATEGORIES = [
  'All Components',
  'Controls',
  'Overlays',
  'Forms',
  'Auth',
  'Navigation',
  'Layout',
  'Chat',
  'Profile',
  'Lists',
  'Commerce',
] as const;

/**
 * The showcase is a React Native Web bundle: the served HTML is an empty shell and the
 * first paint happens after the JS boots. Waiting for a known control is the only
 * reliable signal that the app is interactive.
 */
export async function openShowcase(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Publish', exact: true }).first().waitFor();
  // Sections slide in; a measurement taken mid-entrance is not of the resting screen.
  await waitForAnimations(page);
}

export async function openCategory(page: Page, category: string) {
  await page.getByText(category, { exact: true }).first().click();
  // Category switching swaps the whole content tree; give it a commit before asserting.
  await page.waitForTimeout(400);
  await waitForAnimations(page);
}

/**
 * React Native Web arms a modal's `Escape` handler from the `onShow` callback, which fires
 * when the entry animation *ends*. Until then the key is ignored. Waiting for animations
 * to settle is therefore part of the contract, not test flake padding — see the note in
 * `docs/stability.md` > Known gaps.
 */
export async function waitForAnimations(page: Page) {
  await page.waitForFunction(
    () =>
      document
        .getAnimations()
        // Skeleton shimmer and pulse loop forever; they are never "settled".
        .filter((a) => a.effect?.getTiming().iterations !== Infinity)
        .every((a) => a.playState !== 'running'),
    undefined,
    { timeout: 5_000 }
  );
}

/**
 * Waits until no inline style has changed for 150 ms. Reanimated moves things by writing
 * inline styles each frame, which `getAnimations` does not see, so a toast still fading in
 * passes `waitForAnimations` and reads as low contrast. Gives up after 3 s, so a loop that
 * never ends, such as a spinner, only delays the check.
 */
export async function waitForStillStyles(page: Page) {
  await page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        let quiet: ReturnType<typeof setTimeout>;
        const observer = new MutationObserver(() => {
          clearTimeout(quiet);
          quiet = setTimeout(done, 150);
        });
        const cap = setTimeout(done, 3_000);
        function done() {
          observer.disconnect();
          clearTimeout(cap);
          clearTimeout(quiet);
          resolve();
        }
        observer.observe(document.body, {
          attributes: true,
          attributeFilter: ['style'],
          subtree: true,
        });
        quiet = setTimeout(done, 150);
      })
  );
}
