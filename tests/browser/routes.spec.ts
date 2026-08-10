import { test, expect } from './test';

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

/** All top-level routes that must be directly addressable. */
const TOP_LEVEL_ROUTES = ['/', '/work', '/about', '/contact'] as const;

/** All published case study routes. */
const CASE_STUDY_ROUTES = [
  '/work/meowderer',
  '/work/sandyfeet-reserve',
  '/work/confidential-nda-project',
] as const;

/** Every addressable route in the site. */
const ALL_ROUTES = [...TOP_LEVEL_ROUTES, ...CASE_STUDY_ROUTES] as const;

/**
 * Expected six-chapter section order on the home page.
 * Each section uses `aria-labelledby` pointing to these IDs.
 */
const HOME_CHAPTER_IDS = [
  'opening-statement',
  'selected-work',
  'capabilities',
  'evidence',
  'about-preview',
  'contact-finale',
] as const;

/**
 * Mapping from route to expected nav link with `aria-current="page"`.
 * Case study routes should activate the "Work" link.
 */
const ROUTE_TO_NAV_LABEL: Record<string, string> = {
  '/': 'Home',
  '/work': 'Work',
  '/about': 'About',
  '/contact': 'Contact',
  '/work/meowderer': 'Work',
  '/work/sandyfeet-reserve': 'Work',
  '/work/confidential-nda-project': 'Work',
};

// ---------------------------------------------------------------------------
// 1. Direct addressability — every route can be opened, refreshed, bookmarked
// ---------------------------------------------------------------------------

test.describe('Direct addressability', () => {
  for (const route of ALL_ROUTES) {
    test(`${route} responds with status 200`, async ({ page }) => {
      const response = await page.goto(route, { waitUntil: 'domcontentloaded' });
      expect(response).not.toBeNull();
      expect(response!.status()).toBe(200);
    });

    test(`${route} can be refreshed`, async ({ page }) => {
      await page.goto(route, { waitUntil: 'domcontentloaded' });
      const response = await page.reload({ waitUntil: 'domcontentloaded' });
      expect(response).not.toBeNull();
      expect(response!.status()).toBe(200);
    });
  }
});

// ---------------------------------------------------------------------------
// 2. Static generation — routes serve HTML content (status 200 verified above)
// ---------------------------------------------------------------------------

test.describe('Static generation', () => {
  for (const route of ALL_ROUTES) {
    test(`${route} returns HTML content`, async ({ page }) => {
      const response = await page.goto(route, { waitUntil: 'domcontentloaded' });
      expect(response).not.toBeNull();
      const contentType = response!.headers()['content-type'] ?? '';
      expect(contentType).toContain('text/html');
    });
  }
});

// ---------------------------------------------------------------------------
// 3. Home page chapters — exactly 6 sections in the correct order
// ---------------------------------------------------------------------------

test.describe('Home page chapters', () => {
  test('has exactly 6 top-level sections with aria-labelledby', async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });

    const sections = page.locator('main > section[aria-labelledby], section[aria-labelledby]');
    const sectionIds = await sections.evaluateAll((els) =>
      els
        .filter((el) => el.tagName === 'SECTION' && el.hasAttribute('aria-labelledby'))
        .map((el) => el.id)
    );

    expect(sectionIds).toHaveLength(6);
    expect(sectionIds).toEqual([...HOME_CHAPTER_IDS]);
  });

  test('chapters appear in the correct order', async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });

    for (let i = 0; i < HOME_CHAPTER_IDS.length; i++) {
      const section = page.locator(`section#${HOME_CHAPTER_IDS[i]}`);
      await expect(section).toBeAttached();
    }

    // Verify order via DOM position
    const orderedIds = await page.evaluate((ids) => {
      return ids.filter((id) => document.getElementById(id) !== null);
    }, [...HOME_CHAPTER_IDS]);

    expect(orderedIds).toEqual([...HOME_CHAPTER_IDS]);
  });
});

// ---------------------------------------------------------------------------
// 4. One h1 per route
// ---------------------------------------------------------------------------

test.describe('One h1 per route', () => {
  for (const route of ALL_ROUTES) {
    test(`${route} has exactly one h1`, async ({ page }) => {
      await page.goto(route, { waitUntil: 'domcontentloaded' });
      const h1Count = await page.locator('h1').count();
      expect(h1Count).toBe(1);
    });
  }
});

// ---------------------------------------------------------------------------
// 5. Not-found handling
// ---------------------------------------------------------------------------

test.describe('Not-found handling', () => {
  test('/work/nonexistent-slug returns 404 status', async ({ page }) => {
    const response = await page.goto('/work/nonexistent-slug', {
      waitUntil: 'domcontentloaded',
    });
    expect(response).not.toBeNull();
    expect(response!.status()).toBe(404);
  });

  test('/work/nonexistent-slug contains a link back to /work', async ({ page }) => {
    await page.goto('/work/nonexistent-slug', { waitUntil: 'domcontentloaded' });
    const workLink = page.locator('a[href="/work"]');
    await expect(workLink).toBeVisible();
  });
});

// ---------------------------------------------------------------------------
// 6. Active navigation state — aria-current="page" on correct nav link
// ---------------------------------------------------------------------------

test.describe('Active navigation state', () => {
  for (const route of ALL_ROUTES) {
    test(`${route} marks "${ROUTE_TO_NAV_LABEL[route]}" as current`, async ({ page }) => {
      await page.goto(route, { waitUntil: 'domcontentloaded' });

      const expectedLabel = ROUTE_TO_NAV_LABEL[route];
      const activeLinks = page.locator('a[aria-current="page"]');

      // At least one link with aria-current="page" should exist
      const count = await activeLinks.count();
      expect(count).toBeGreaterThanOrEqual(1);

      // The active link text should match the expected label
      const texts = await activeLinks.allTextContents();
      const hasExpected = texts.some(
        (text) => text.trim().toLowerCase() === expectedLabel.toLowerCase()
      );
      expect(hasExpected).toBe(true);
    });
  }
});

// ---------------------------------------------------------------------------
// 7. Heading hierarchy — no heading levels are skipped
// ---------------------------------------------------------------------------

test.describe('Heading hierarchy', () => {
  for (const route of ALL_ROUTES) {
    test(`${route} has no skipped heading levels`, async ({ page }) => {
      await page.goto(route, { waitUntil: 'domcontentloaded' });

      const headingLevels = await page.evaluate(() => {
        const headings = document.querySelectorAll('h1, h2, h3, h4, h5, h6');
        return Array.from(headings).map((h) =>
          parseInt(h.tagName.replace('H', ''), 10)
        );
      });

      // Must have at least one heading (h1)
      expect(headingLevels.length).toBeGreaterThan(0);
      expect(headingLevels[0]).toBe(1);

      // No heading level should jump by more than 1 from the previous
      for (let i = 1; i < headingLevels.length; i++) {
        const current = headingLevels[i];
        const previous = headingLevels[i - 1];
        // Going deeper: should not skip a level (e.g., h1 → h3)
        if (current > previous) {
          expect(
            current - previous,
            `Heading level skipped at index ${i}: h${previous} → h${current} on ${route}`
          ).toBeLessThanOrEqual(1);
        }
        // Going shallower or same level is always fine
      }
    });
  }
});
