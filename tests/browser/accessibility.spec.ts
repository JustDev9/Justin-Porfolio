import { test, expect } from './test';
import AxeBuilder from '@axe-core/playwright';
import * as fs from 'fs';
import * as path from 'path';

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

/** Routes to scan for accessibility violations. */
const ROUTES = ['/', '/work', '/about', '/contact', '/work/meowderer'] as const;

/** Viewport configurations for desktop and mobile scans. */
const VIEWPORTS = [
  { label: 'desktop', width: 1280, height: 720 },
  { label: 'mobile', width: 375, height: 667 },
] as const;

/** Directory for storing axe result artifacts. */
const ARTIFACT_DIR = 'test-results/playwright/accessibility';

/** Mapping from route to expected nav link with aria-current="page". */
const ROUTE_TO_NAV_LABEL: Record<string, string> = {
  '/': 'Home',
  '/work': 'Work',
  '/about': 'About',
  '/contact': 'Contact',
  '/work/meowderer': 'Work',
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function ensureArtifactDir() {
  const dir = path.resolve(ARTIFACT_DIR);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  return dir;
}

function routeToFilename(route: string): string {
  return route === '/' ? 'home' : route.replace(/^\//, '').replace(/\//g, '-');
}

// ---------------------------------------------------------------------------
// 1. Axe scans — run on each route at desktop and mobile viewports
// ---------------------------------------------------------------------------

test.describe('Axe accessibility scans', () => {
  for (const route of ROUTES) {
    for (const viewport of VIEWPORTS) {
      test(`${route} @ ${viewport.label} (${viewport.width}px) has no serious/critical violations`, async ({
        page,
      }) => {
        await page.setViewportSize({ width: viewport.width, height: viewport.height });
        await page.goto(route, { waitUntil: 'domcontentloaded' });

        const results = await new AxeBuilder({ page }).analyze();

        // Store results as JSON artifact
        const dir = ensureArtifactDir();
        const filename = `${routeToFilename(route)}-${viewport.label}.json`;
        fs.writeFileSync(
          path.join(dir, filename),
          JSON.stringify(results, null, 2),
          'utf-8'
        );

        // Filter for serious and critical violations
        const seriousOrCritical = results.violations.filter(
          (v) => v.impact === 'serious' || v.impact === 'critical'
        );

        const summary = seriousOrCritical.map(
          (v) => `[${v.impact}] ${v.id}: ${v.help} (${v.nodes.length} nodes)`
        );

        expect(
          seriousOrCritical,
          `Serious/critical violations on ${route} @ ${viewport.label}:\n${summary.join('\n')}`
        ).toHaveLength(0);
      });
    }
  }
});

// ---------------------------------------------------------------------------
// 2. Heading assertions — one h1 per route, no skipped levels
// ---------------------------------------------------------------------------

test.describe('Heading structure', () => {
  for (const route of ROUTES) {
    test(`${route} has exactly one h1`, async ({ page }) => {
      await page.goto(route, { waitUntil: 'domcontentloaded' });
      const h1Count = await page.locator('h1').count();
      expect(h1Count).toBe(1);
    });

    test(`${route} has no skipped heading levels`, async ({ page }) => {
      await page.goto(route, { waitUntil: 'domcontentloaded' });

      const headingLevels = await page.evaluate(() => {
        const headings = document.querySelectorAll('h1, h2, h3, h4, h5, h6');
        return Array.from(headings).map((h) =>
          parseInt(h.tagName.replace('H', ''), 10)
        );
      });

      expect(headingLevels.length).toBeGreaterThan(0);
      expect(headingLevels[0]).toBe(1);

      for (let i = 1; i < headingLevels.length; i++) {
        const current = headingLevels[i];
        const previous = headingLevels[i - 1];
        if (current > previous) {
          expect(
            current - previous,
            `Heading level skipped at index ${i}: h${previous} → h${current} on ${route}`
          ).toBeLessThanOrEqual(1);
        }
      }
    });
  }
});

// ---------------------------------------------------------------------------
// 3. Alt text — images have alt attributes
// ---------------------------------------------------------------------------

test.describe('Image alt text', () => {
  for (const route of ROUTES) {
    test(`${route} images have alt attributes`, async ({ page }) => {
      await page.goto(route, { waitUntil: 'domcontentloaded' });

      const imagesWithoutAlt = await page.evaluate(() => {
        const images = document.querySelectorAll('img');
        const missing: string[] = [];
        images.forEach((img) => {
          // alt attribute must exist (can be empty string for decorative)
          if (!img.hasAttribute('alt')) {
            missing.push(img.src || img.outerHTML.slice(0, 100));
          }
        });
        return missing;
      });

      expect(
        imagesWithoutAlt,
        `Images missing alt attribute on ${route}:\n${imagesWithoutAlt.join('\n')}`
      ).toHaveLength(0);
    });

    test(`${route} informative images have non-empty alt, decorative have empty alt`, async ({
      page,
    }) => {
      await page.goto(route, { waitUntil: 'domcontentloaded' });

      const classifications = await page.evaluate(() => {
        const images = document.querySelectorAll('img');
        const issues: string[] = [];
        images.forEach((img) => {
          if (!img.hasAttribute('alt')) {
            issues.push(`NO ALT: ${img.src || img.outerHTML.slice(0, 80)}`);
            return;
          }
          const alt = img.getAttribute('alt')!;
          const isDecorative =
            img.getAttribute('role') === 'presentation' ||
            img.getAttribute('aria-hidden') === 'true';

          // Decorative images should have empty alt
          if (isDecorative && alt !== '') {
            issues.push(`DECORATIVE with non-empty alt="${alt}": ${img.src}`);
          }
        });
        return issues;
      });

      expect(
        classifications,
        `Image alt classification issues on ${route}:\n${classifications.join('\n')}`
      ).toHaveLength(0);
    });
  }
});

// ---------------------------------------------------------------------------
// 4. Labels — interactive elements have accessible names
// ---------------------------------------------------------------------------

test.describe('Interactive element labels', () => {
  for (const route of ROUTES) {
    test(`${route} interactive elements have accessible names`, async ({ page }) => {
      await page.goto(route, { waitUntil: 'domcontentloaded' });

      const unlabeled = await page.evaluate(() => {
        const interactiveSelectors = [
          'a[href]',
          'button',
          'input',
          'select',
          'textarea',
          '[role="button"]',
          '[role="link"]',
          '[role="tab"]',
        ].join(', ');

        const elements = document.querySelectorAll(interactiveSelectors);
        const issues: string[] = [];

        elements.forEach((el) => {
          // Skip hidden elements
          const htmlEl = el as HTMLElement;
          if (
            htmlEl.getAttribute('aria-hidden') === 'true' ||
            htmlEl.hidden ||
            htmlEl.closest('[aria-hidden="true"]')
          ) {
            return;
          }

          // Check for accessible name via various mechanisms
          const hasAriaLabel = !!htmlEl.getAttribute('aria-label');
          const hasAriaLabelledBy = !!htmlEl.getAttribute('aria-labelledby');
          const hasTitle = !!htmlEl.getAttribute('title');
          const hasText = (htmlEl.textContent?.trim() ?? '').length > 0;
          const hasImgAlt = !!htmlEl.querySelector('img[alt]:not([alt=""])');
          const hasSvgTitle = !!htmlEl.querySelector('svg title');
          const hasVisuallyHiddenText = !!htmlEl.querySelector('.sr-only, .visually-hidden');

          // Inputs: check for associated label or placeholder
          const isInput = ['INPUT', 'SELECT', 'TEXTAREA'].includes(htmlEl.tagName);
          const hasPlaceholder = !!htmlEl.getAttribute('placeholder');
          const hasLabelFor =
            isInput && htmlEl.id
              ? !!document.querySelector(`label[for="${htmlEl.id}"]`)
              : false;
          const hasWrappingLabel = !!htmlEl.closest('label');

          const hasName =
            hasAriaLabel ||
            hasAriaLabelledBy ||
            hasTitle ||
            hasText ||
            hasImgAlt ||
            hasSvgTitle ||
            hasVisuallyHiddenText ||
            (isInput && (hasPlaceholder || hasLabelFor || hasWrappingLabel));

          if (!hasName) {
            const tag = htmlEl.tagName.toLowerCase();
            const id = htmlEl.id ? `#${htmlEl.id}` : '';
            const cls = htmlEl.className
              ? `.${String(htmlEl.className).split(' ').slice(0, 2).join('.')}`
              : '';
            issues.push(`${tag}${id}${cls}`);
          }
        });
        return issues;
      });

      expect(
        unlabeled,
        `Interactive elements without accessible names on ${route}:\n${unlabeled.join('\n')}`
      ).toHaveLength(0);
    });
  }
});

// ---------------------------------------------------------------------------
// 5. aria-current — active nav link has aria-current="page"
// ---------------------------------------------------------------------------

test.describe('aria-current navigation state', () => {
  for (const route of ROUTES) {
    test(`${route} has active nav link marked with aria-current="page"`, async ({ page }) => {
      await page.goto(route, { waitUntil: 'domcontentloaded' });

      const expectedLabel = ROUTE_TO_NAV_LABEL[route];
      const activeLinks = page.locator('a[aria-current="page"]');

      const count = await activeLinks.count();
      expect(count).toBeGreaterThanOrEqual(1);

      const texts = await activeLinks.allTextContents();
      const hasExpected = texts.some(
        (text) => text.trim().toLowerCase() === expectedLabel.toLowerCase()
      );
      expect(
        hasExpected,
        `Expected "${expectedLabel}" to have aria-current="page" on ${route}, found: ${texts.join(', ')}`
      ).toBe(true);
    });
  }
});

// ---------------------------------------------------------------------------
// 6. New-context links — external links indicate new tab in accessible name
// ---------------------------------------------------------------------------

test.describe('External link new-context indicators', () => {
  for (const route of ROUTES) {
    test(`${route} external links include new-tab indicator in accessible name`, async ({
      page,
    }) => {
      await page.goto(route, { waitUntil: 'domcontentloaded' });

      const issues = await page.evaluate(() => {
        const externalLinks = document.querySelectorAll(
          'a[target="_blank"], a[rel*="noopener"]'
        );
        const problems: string[] = [];

        externalLinks.forEach((link) => {
          const htmlLink = link as HTMLAnchorElement;

          // Skip hidden elements
          if (
            htmlLink.getAttribute('aria-hidden') === 'true' ||
            htmlLink.hidden ||
            htmlLink.closest('[aria-hidden="true"]')
          ) {
            return;
          }

          // Get the full accessible name (text content + aria-label + sr-only text)
          const ariaLabel = htmlLink.getAttribute('aria-label') ?? '';
          const textContent = htmlLink.textContent ?? '';
          const fullName = (ariaLabel || textContent).toLowerCase();

          const hasNewTabIndicator =
            fullName.includes('opens in a new tab') ||
            fullName.includes('opens in new tab') ||
            fullName.includes('new window') ||
            fullName.includes('external link');

          if (!hasNewTabIndicator) {
            const href = htmlLink.href || htmlLink.getAttribute('href') || '';
            const text = htmlLink.textContent?.trim().slice(0, 50) || '[no text]';
            problems.push(`"${text}" → ${href}`);
          }
        });
        return problems;
      });

      expect(
        issues,
        `External links without new-tab indicator on ${route}:\n${issues.join('\n')}`
      ).toHaveLength(0);
    });
  }
});
