import { test, expect } from './test';

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

/** Routes to capture for visual regression. */
const ROUTES = ['/', '/work', '/about', '/contact', '/work/meowderer'] as const;

/** Viewport configurations. */
const VIEWPORTS = [
  { label: 'desktop', width: 1280, height: 720 },
  { label: 'mobile', width: 375, height: 667 },
] as const;

/** Motion settings. */
const MOTION_MODES = ['full-motion', 'reduced-motion'] as const;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Wait for the page to stabilise: network idle, fonts loaded, and
 * animations/transitions settled.
 */
async function waitForStability(page: import('@playwright/test').Page) {
  await page.waitForLoadState('networkidle');

  // Wait for document fonts to be ready
  await page.evaluate(() => document.fonts.ready);

  // Allow remaining CSS transitions / JS animations to settle
  await page.waitForTimeout(500);
}

// ---------------------------------------------------------------------------
// Visual regression tests
// ---------------------------------------------------------------------------

test.describe('Visual regression', () => {
  for (const route of ROUTES) {
    for (const viewport of VIEWPORTS) {
      for (const motion of MOTION_MODES) {
        const snapshotName = `${route === '/' ? 'home' : route.replace(/\//g, '-').slice(1)}-${viewport.label}-${motion}.png`;

        test(`${route} @ ${viewport.label} (${motion})`, async ({ page }) => {
          // Set viewport size
          await page.setViewportSize({
            width: viewport.width,
            height: viewport.height,
          });

          // Emulate reduced motion when required
          if (motion === 'reduced-motion') {
            await page.emulateMedia({ reducedMotion: 'reduce' });
          }

          // Navigate and wait for stability
          await page.goto(route, { waitUntil: 'domcontentloaded' });
          await waitForStability(page);

          // Capture and compare against versioned baseline
          await expect(page).toHaveScreenshot(snapshotName, {
            maxDiffPixelRatio: 0.01,
            fullPage: true,
          });
        });
      }
    }
  }
});
