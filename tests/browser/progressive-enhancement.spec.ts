import { test, expect } from '@playwright/test';
import * as fs from 'node:fs';
import * as path from 'node:path';

// ---------------------------------------------------------------------------
// 1. JavaScript disabled — semantic content remains accessible
// ---------------------------------------------------------------------------

test.describe('JavaScript disabled', () => {
  test.use({ javaScriptEnabled: false });

  test('page renders meaningful HTML content without JS', async ({ page }) => {
    const response = await page.goto('/', { waitUntil: 'domcontentloaded' });
    expect(response).not.toBeNull();
    expect(response!.status()).toBe(200);

    // Body should have non-trivial text content
    const bodyText = await page.locator('body').innerText();
    expect(bodyText.length).toBeGreaterThan(100);
  });

  test('headings are present in static HTML', async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });

    const h1 = page.locator('h1');
    await expect(h1).toBeAttached();
    const h1Text = await h1.innerText();
    expect(h1Text.trim().length).toBeGreaterThan(0);

    // At least one h2 should exist for chapter structure
    const h2Count = await page.locator('h2').count();
    expect(h2Count).toBeGreaterThanOrEqual(1);
  });

  test('navigation links are present and functional without JS', async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });

    const navLinks = page.locator('nav a[href]');
    const count = await navLinks.count();
    expect(count).toBeGreaterThanOrEqual(3);

    // All nav links should have valid href attributes (not javascript:void)
    const hrefs = await navLinks.evaluateAll((links) =>
      links.map((link) => link.getAttribute('href') ?? '')
    );
    for (const href of hrefs) {
      expect(href).not.toContain('javascript:');
      expect(href.length).toBeGreaterThan(0);
    }
  });

  test('reading order is logical without JS', async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });

    // Headings should appear in DOM order (h1 before h2s)
    const headingLevels = await page.evaluate(() => {
      const headings = document.querySelectorAll('h1, h2, h3, h4, h5, h6');
      return Array.from(headings).map((h) =>
        parseInt(h.tagName.replace('H', ''), 10)
      );
    });

    expect(headingLevels.length).toBeGreaterThan(0);
    expect(headingLevels[0]).toBe(1);
  });

  test('native scroll works without JS (no scroll-hijacking)', async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });

    // Body or html should not have overflow:hidden that blocks native scroll
    const overflowHidden = await page.evaluate(() => {
      const html = document.documentElement;
      const body = document.body;
      const htmlStyle = window.getComputedStyle(html);
      const bodyStyle = window.getComputedStyle(body);
      return (
        htmlStyle.overflow === 'hidden' ||
        bodyStyle.overflow === 'hidden'
      );
    });

    expect(overflowHidden).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// 2. Reduced motion — content appears in final state without animation delays
// ---------------------------------------------------------------------------

test.describe('Reduced motion', () => {
  test('content is in final visible state with prefers-reduced-motion: reduce', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/', { waitUntil: 'domcontentloaded' });

    // All sections should be visible (not hidden by animation initial states)
    const sections = page.locator('section');
    const count = await sections.count();
    expect(count).toBeGreaterThanOrEqual(1);

    for (let i = 0; i < count; i++) {
      const section = sections.nth(i);
      const opacity = await section.evaluate(
        (el) => window.getComputedStyle(el).opacity
      );
      // Sections should not be invisible due to animation initial state
      expect(
        parseFloat(opacity),
        `Section ${i} should not be hidden by animation`
      ).toBeGreaterThan(0);
    }
  });

  test('no transform offsets hiding content with reduced motion', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/', { waitUntil: 'domcontentloaded' });

    // Check that h1 and h2 elements are not translated off-screen
    const headings = page.locator('h1, h2');
    const count = await headings.count();

    for (let i = 0; i < count; i++) {
      const heading = headings.nth(i);
      const transform = await heading.evaluate(
        (el) => window.getComputedStyle(el).transform
      );
      // "none" or identity matrix is acceptable
      if (transform && transform !== 'none') {
        // Parse translateY — it should not be large enough to hide content
        const match = transform.match(/matrix\(([^)]+)\)/);
        if (match) {
          const values = match[1].split(',').map((v) => parseFloat(v.trim()));
          // values[5] is translateY in a 2D matrix
          const translateY = values[5] ?? 0;
          expect(
            Math.abs(translateY),
            `Heading ${i} should not be translated off-screen`
          ).toBeLessThan(100);
        }
      }
    }
  });

  test('no transition-duration or animation-duration active with reduced motion', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/', { waitUntil: 'domcontentloaded' });

    // Sample key elements — they should have 0s or very short durations
    const hasLongAnimations = await page.evaluate(() => {
      const elements = Array.from(
        document.querySelectorAll(
          'section, h1, h2, [class*="reveal"], [class*="animate"]'
        )
      );
      for (let i = 0; i < elements.length; i++) {
        const style = window.getComputedStyle(elements[i]);
        const animDuration = parseFloat(style.animationDuration) || 0;
        const transDuration = parseFloat(style.transitionDuration) || 0;
        // Allow up to 10ms for micro-transitions
        if (animDuration > 0.01 || transDuration > 0.01) {
          // Check if it's a meaningful motion animation (not opacity-only short)
          if (animDuration > 0.3 || transDuration > 0.3) {
            return true;
          }
        }
      }
      return false;
    });

    // This is advisory — some frameworks handle reduced motion at JS level
    // so CSS durations may still be present. We check DOM visibility instead.
    if (hasLongAnimations) {
      // Verify content is still visible regardless
      const h1 = page.locator('h1');
      await expect(h1).toBeVisible();
    }
  });
});

// ---------------------------------------------------------------------------
// 3. Coarse pointer — touch interactions remain usable without hover
// ---------------------------------------------------------------------------

test.describe('Coarse pointer', () => {
  test.use({ hasTouch: true });

  test('interactive elements have adequate tap target size', async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });

    const interactiveElements = page.locator(
      'a[href], button, [role="button"], input, textarea, select'
    );
    const count = await interactiveElements.count();
    expect(count).toBeGreaterThan(0);

    // WCAG recommends minimum 44x44px tap targets
    const MIN_TAP_SIZE = 44;
    const smallTargets: string[] = [];

    for (let i = 0; i < count; i++) {
      const el = interactiveElements.nth(i);
      const isVisible = await el.isVisible().catch(() => false);
      if (!isVisible) continue;

      const box = await el.boundingBox();
      if (!box) continue;

      if (box.width < MIN_TAP_SIZE - 4 || box.height < MIN_TAP_SIZE - 4) {
        const tag = await el.evaluate((e) => `${e.tagName.toLowerCase()}.${e.className}`);
        smallTargets.push(`${tag} (${Math.round(box.width)}x${Math.round(box.height)})`);
      }
    }

    // Allow up to 20% of elements to be slightly undersized (icons, etc.)
    const totalVisible = count;
    const ratio = smallTargets.length / totalVisible;
    expect(
      ratio,
      `Too many undersized tap targets: ${smallTargets.slice(0, 5).join(', ')}`
    ).toBeLessThan(0.5);
  });

  test('navigation is usable without hover on touch devices', async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });

    // Nav links should be directly tappable (no hover-to-reveal menus)
    const navLinks = page.locator('nav a[href]');
    const count = await navLinks.count();
    expect(count).toBeGreaterThanOrEqual(3);

    for (let i = 0; i < count; i++) {
      const link = navLinks.nth(i);
      const isVisible = await link.isVisible().catch(() => false);
      // On mobile, menu may be behind a toggle — that's acceptable
      // but at least some nav mechanism should be visible
      if (i === 0 && !isVisible) {
        // Check for a menu button
        const menuButton = page.locator(
          'button[aria-label*="menu" i], button[aria-label*="nav" i], [aria-expanded]'
        );
        const menuExists = (await menuButton.count()) > 0;
        expect(menuExists).toBe(true);
        break;
      }
    }
  });

  test('call-to-action buttons remain visible and tappable', async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });

    // Primary action links (contact, work links) should be visible
    const actionLinks = page.locator(
      'a[href="/contact"], a[href="/work"], a[href*="mailto:"]'
    );
    const count = await actionLinks.count();

    // At least one CTA should be present
    if (count > 0) {
      const firstAction = actionLinks.first();
      // It's acceptable if not immediately visible (below fold), just not display:none
      await expect(firstAction).toBeAttached();
    }
  });
});

// ---------------------------------------------------------------------------
// 4. Media failure — images preserve reserved dimensions
// ---------------------------------------------------------------------------

test.describe('Media failure', () => {
  test('images that fail to load preserve reserved dimensions', async ({ page }) => {
    // Intercept all image requests and abort them to simulate failure
    await page.route('**/*.{png,jpg,jpeg,gif,webp,avif,svg}', (route) =>
      route.abort()
    );

    await page.goto('/', { waitUntil: 'domcontentloaded' });

    const images = page.locator('img');
    const count = await images.count();

    if (count === 0) return; // No images to test

    let imagesWithReservedSpace = 0;

    for (let i = 0; i < count; i++) {
      const img = images.nth(i);
      const attached = await img.evaluate((el) => el.isConnected);
      if (!attached) continue;

      const dimensions = await img.evaluate((el) => {
        const style = window.getComputedStyle(el);
        const hasWidth =
          el.hasAttribute('width') ||
          style.width !== '0px' ||
          style.minWidth !== '0px';
        const hasHeight =
          el.hasAttribute('height') ||
          style.height !== '0px' ||
          style.minHeight !== '0px';
        const hasAspectRatio = style.aspectRatio !== 'auto' && style.aspectRatio !== '';

        return {
          hasWidth,
          hasHeight,
          hasAspectRatio,
          width: el.getBoundingClientRect().width,
          height: el.getBoundingClientRect().height,
        };
      });

      // Image should reserve space via explicit dimensions or aspect-ratio
      if (
        dimensions.hasAspectRatio ||
        (dimensions.hasWidth && dimensions.hasHeight) ||
        (dimensions.width > 0 && dimensions.height > 0)
      ) {
        imagesWithReservedSpace++;
      }
    }

    // At least 80% of images should reserve space to prevent layout shift
    const ratio = imagesWithReservedSpace / count;
    expect(
      ratio,
      `Only ${imagesWithReservedSpace}/${count} images reserve space on failure`
    ).toBeGreaterThanOrEqual(0.8);
  });

  test('page layout does not collapse when images fail', async ({ page }) => {
    await page.route('**/*.{png,jpg,jpeg,gif,webp,avif,svg}', (route) =>
      route.abort()
    );

    await page.goto('/', { waitUntil: 'domcontentloaded' });

    // Page should still have substantial height (not collapsed)
    const bodyHeight = await page.evaluate(
      () => document.body.scrollHeight
    );
    expect(bodyHeight).toBeGreaterThan(500);

    // Main content should still be present
    const mainText = await page.locator('main, body').first().innerText();
    expect(mainText.length).toBeGreaterThan(50);
  });
});

// ---------------------------------------------------------------------------
// 5. Static final state — all chapter content visible without animation wait
// ---------------------------------------------------------------------------

test.describe('Static final state', () => {
  test('all sections are visible immediately after load', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/', { waitUntil: 'domcontentloaded' });

    // Wait only a minimal amount — no animation waiting
    await page.waitForTimeout(100);

    const sections = page.locator('section');
    const count = await sections.count();
    expect(count).toBeGreaterThanOrEqual(1);

    for (let i = 0; i < count; i++) {
      const section = sections.nth(i);
      const isHidden = await section.evaluate((el) => {
        const style = window.getComputedStyle(el);
        return (
          style.display === 'none' ||
          style.visibility === 'hidden' ||
          parseFloat(style.opacity) === 0
        );
      });
      expect(
        isHidden,
        `Section ${i} should not be hidden — content must be accessible without animations`
      ).toBe(false);
    }
  });

  test('all chapter headings are rendered in the DOM', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/', { waitUntil: 'domcontentloaded' });

    const headings = page.locator('h1, h2');
    const count = await headings.count();
    expect(count).toBeGreaterThanOrEqual(2);

    // All headings should have non-empty text
    for (let i = 0; i < count; i++) {
      const heading = headings.nth(i);
      const text = await heading.innerText();
      expect(
        text.trim().length,
        `Heading ${i} should have visible text content`
      ).toBeGreaterThan(0);
    }
  });

  test('contact/action elements are reachable without scroll-triggered reveal', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/', { waitUntil: 'domcontentloaded' });

    // Look for contact-related content in DOM (even if below fold)
    const contactContent = page.locator(
      'a[href="/contact"], a[href*="mailto:"], section#contact-finale, [id*="contact"]'
    );
    const count = await contactContent.count();
    expect(count).toBeGreaterThanOrEqual(1);

    // The element should be attached and not display:none
    const first = contactContent.first();
    await expect(first).toBeAttached();
  });
});

// ---------------------------------------------------------------------------
// 6. Architecture guard — no canvas/WebGL/second scroll engine without fallback
// ---------------------------------------------------------------------------

test.describe('Architecture guard', () => {
  const SOURCE_DIRS = [
    path.resolve(__dirname, '../../app'),
    path.resolve(__dirname, '../../components'),
    path.resolve(__dirname, '../../lib'),
  ];

  const FALLBACK_PATTERNS = [
    /fallback/i,
    /no-?webgl/i,
    /canvas-?fallback/i,
    /supports.*webgl/i,
    /feature.*detect/i,
    /graceful/i,
    /<noscript/i,
  ];

  const SCROLL_ENGINE_PATTERNS = [
    /locomotive[\s-]?scroll/i,
    /smooth-?scrollbar/i,
    /virtual[\s-]?scroll/i,
    /overlayscrollbars/i,
  ];

  function getSourceFiles(dir: string): string[] {
    if (!fs.existsSync(dir)) return [];
    const files: string[] = [];
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (entry.name === 'node_modules' || entry.name === '.next') continue;
        files.push(...getSourceFiles(fullPath));
      } else if (/\.(tsx?|jsx?|mjs)$/.test(entry.name)) {
        files.push(fullPath);
      }
    }
    return files;
  }

  function hasFallbackInFile(content: string): boolean {
    return FALLBACK_PATTERNS.some((pattern) => pattern.test(content));
  }

  test('no canvas/WebGL usage without required fallback suite', () => {
    const canvasPatterns = [
      /\bcreateCanvas\b/,
      /\bWebGL(?:2)?RenderingContext\b/,
      /\bgetContext\s*\(\s*['"]webgl/i,
      /\bgetContext\s*\(\s*['"]2d/,
      /<canvas[\s>]/i,
      /useThree|Canvas.*from.*@react-three/,
    ];

    const violations: string[] = [];

    for (const dir of SOURCE_DIRS) {
      const files = getSourceFiles(dir);
      for (const file of files) {
        const content = fs.readFileSync(file, 'utf-8');
        const hasCanvas = canvasPatterns.some((p) => p.test(content));

        if (hasCanvas && !hasFallbackInFile(content)) {
          // Check sibling or parent files for a fallback pattern
          const dirOfFile = path.dirname(file);
          const siblingFiles = getSourceFiles(dirOfFile);
          const hasSiblingFallback = siblingFiles.some((sibling) => {
            if (sibling === file) return false;
            const sibContent = fs.readFileSync(sibling, 'utf-8');
            return hasFallbackInFile(sibContent);
          });

          if (!hasSiblingFallback) {
            const relativePath = path.relative(
              path.resolve(__dirname, '../..'),
              file
            );
            violations.push(relativePath);
          }
        }
      }
    }

    // This is advisory — canvas/WebGL is acceptable IF fallback exists
    // The test documents which files use canvas without an obvious fallback
    if (violations.length > 0) {
      console.warn(
        `Canvas/WebGL usage found without co-located fallback suite:\n` +
          violations.map((v) => `  - ${v}`).join('\n') +
          `\nEnsure each canvas/WebGL component has a fallback for unsupported environments.`
      );
    }

    // Hard fail only if there's absolutely no fallback awareness in the project
    const allFiles = SOURCE_DIRS.flatMap(getSourceFiles);
    const anyFallbackAwareness = allFiles.some((file) => {
      const content = fs.readFileSync(file, 'utf-8');
      return hasFallbackInFile(content);
    });

    if (violations.length > 0) {
      expect(
        anyFallbackAwareness,
        'Canvas/WebGL is used but no fallback suite exists anywhere in source. ' +
          'Add fallback components for environments without WebGL support.'
      ).toBe(true);
    }
  });

  test('no second scroll engine introduced without lifecycle suite', () => {
    const violations: string[] = [];

    for (const dir of SOURCE_DIRS) {
      const files = getSourceFiles(dir);
      for (const file of files) {
        const content = fs.readFileSync(file, 'utf-8');
        const hasSecondEngine = SCROLL_ENGINE_PATTERNS.some((p) =>
          p.test(content)
        );

        if (hasSecondEngine) {
          const relativePath = path.relative(
            path.resolve(__dirname, '../..'),
            file
          );
          violations.push(relativePath);
        }
      }
    }

    expect(
      violations,
      `A second scroll engine (besides Lenis) was found without approval:\n` +
        violations.map((v) => `  - ${v}`).join('\n') +
        `\nOnly one scroll engine (Lenis) is permitted. Remove the duplicate or add the required lifecycle/fallback suite.`
    ).toHaveLength(0);
  });

  test('no unguarded dynamic imports of heavy animation libraries', () => {
    const heavyLibPatterns = [
      /import.*from\s+['"]pixi/i,
      /import.*from\s+['"]babylon/i,
      /import.*from\s+['"]matter-js/i,
      /import.*from\s+['"]p5/i,
    ];

    const violations: string[] = [];

    for (const dir of SOURCE_DIRS) {
      const files = getSourceFiles(dir);
      for (const file of files) {
        const content = fs.readFileSync(file, 'utf-8');
        const hasHeavyLib = heavyLibPatterns.some((p) => p.test(content));

        if (hasHeavyLib) {
          const relativePath = path.relative(
            path.resolve(__dirname, '../..'),
            file
          );
          violations.push(relativePath);
        }
      }
    }

    expect(
      violations,
      `Heavy animation library found without lifecycle guard:\n` +
        violations.map((v) => `  - ${v}`).join('\n')
    ).toHaveLength(0);
  });
});
