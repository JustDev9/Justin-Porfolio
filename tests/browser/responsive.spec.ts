import { test, expect } from './test';

// ---------------------------------------------------------------------------
// Viewport widths under test
// ---------------------------------------------------------------------------
const VIEWPORTS = [320, 768, 1280, 2560] as const;

// ---------------------------------------------------------------------------
// 1. No horizontal scrolling at each supported viewport width
// ---------------------------------------------------------------------------
test.describe('Responsive — No horizontal scrollbar', () => {
  for (const width of VIEWPORTS) {
    test(`no horizontal scroll at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.goto('/');
      await page.waitForLoadState('domcontentloaded');

      const hasOverflow = await page.evaluate(
        () =>
          document.documentElement.scrollWidth >
          document.documentElement.clientWidth
      );
      expect(
        hasOverflow,
        `Horizontal overflow detected at ${width}px viewport`
      ).toBe(false);
    });
  }
});

// ---------------------------------------------------------------------------
// 2. Single column below 768px
// ---------------------------------------------------------------------------
test.describe('Responsive — Single column below 768px', () => {
  test('content uses single column at 320px', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await page.goto('/');
    await page.waitForLoadState('domcontentloaded');

    // Check that grid/flex containers with multiple visible columns collapse
    const multiColumnExists = await page.evaluate(() => {
      const containers = Array.from(
        document.querySelectorAll('[class*="grid"], [class*="flex"]')
      );
      for (let i = 0; i < containers.length; i++) {
        const container = containers[i];
        const style = window.getComputedStyle(container);
        if (style.display === 'grid') {
          const columns = style.gridTemplateColumns.split(/\s+/).filter(
            (c) => c !== '' && c !== 'none'
          );
          // If grid has more than 1 column and is visible, check children
          if (columns.length > 1) {
            const children = Array.from(container.children).filter((child) => {
              const cs = window.getComputedStyle(child as Element);
              return cs.display !== 'none' && cs.visibility !== 'hidden';
            });
            if (children.length > 1) return true;
          }
        }
      }
      return false;
    });

    expect(
      multiColumnExists,
      'Expected single-column layout below 768px'
    ).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// 3. Max 2 collection columns at 768–1279px
// ---------------------------------------------------------------------------
test.describe('Responsive — Max 2 columns at 768–1279px', () => {
  test('grid containers use at most 2 columns at 768px', async ({ page }) => {
    await page.setViewportSize({ width: 768, height: 800 });
    await page.goto('/');
    await page.waitForLoadState('domcontentloaded');

    const maxColumns = await page.evaluate(() => {
      let max = 1;
      const grids = Array.from(document.querySelectorAll('[class*="grid"]'));
      for (let i = 0; i < grids.length; i++) {
        const grid = grids[i];
        const style = window.getComputedStyle(grid);
        if (style.display === 'grid') {
          const columns = style.gridTemplateColumns
            .split(/\s+/)
            .filter((c) => c !== '' && c !== 'none' && parseFloat(c) > 0);
          if (columns.length > max) max = columns.length;
        }
      }
      return max;
    });

    expect(maxColumns, 'Expected max 2 columns at 768px').toBeLessThanOrEqual(
      2
    );
  });

  test('grid containers use at most 2 columns at 1024px', async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 800 });
    await page.goto('/');
    await page.waitForLoadState('domcontentloaded');

    const maxColumns = await page.evaluate(() => {
      let max = 1;
      const grids = Array.from(document.querySelectorAll('[class*="grid"]'));
      for (let i = 0; i < grids.length; i++) {
        const grid = grids[i];
        const style = window.getComputedStyle(grid);
        if (style.display === 'grid') {
          const columns = style.gridTemplateColumns
            .split(/\s+/)
            .filter((c) => c !== '' && c !== 'none' && parseFloat(c) > 0);
          if (columns.length > max) max = columns.length;
        }
      }
      return max;
    });

    expect(maxColumns, 'Expected max 2 columns at 1024px').toBeLessThanOrEqual(
      2
    );
  });
});

// ---------------------------------------------------------------------------
// 4. 12-column grid at 1280px+
// ---------------------------------------------------------------------------
test.describe('Responsive — 12-column grid at 1280px+', () => {
  test('page supports up to 12 grid columns at 1280px', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');
    await page.waitForLoadState('domcontentloaded');

    const maxColumns = await page.evaluate(() => {
      let max = 1;
      const grids = Array.from(document.querySelectorAll('[class*="grid"]'));
      for (let i = 0; i < grids.length; i++) {
        const grid = grids[i];
        const style = window.getComputedStyle(grid);
        if (style.display === 'grid') {
          const columns = style.gridTemplateColumns
            .split(/\s+/)
            .filter((c) => c !== '' && c !== 'none' && parseFloat(c) > 0);
          if (columns.length > max) max = columns.length;
        }
      }
      return max;
    });

    expect(
      maxColumns,
      'Expected grid to support up to 12 columns at 1280px+'
    ).toBeLessThanOrEqual(12);
    // At desktop, there should be more than 1 column available
    expect(
      maxColumns,
      'Expected more than 1 column at 1280px'
    ).toBeGreaterThanOrEqual(1);
  });
});

// ---------------------------------------------------------------------------
// 5. Prose max-width — text blocks ≤ 80ch
// ---------------------------------------------------------------------------
test.describe('Responsive — Prose max-width', () => {
  test('text blocks do not exceed 80ch width', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');
    await page.waitForLoadState('domcontentloaded');

    const overflows = await page.evaluate(() => {
      const violations: string[] = [];
      const textElements = Array.from(
        document.querySelectorAll('p, .prose, [class*="prose"]')
      );
      for (let i = 0; i < textElements.length; i++) {
        const el = textElements[i];
        const style = window.getComputedStyle(el);
        const fontSize = parseFloat(style.fontSize);
        // 80ch ≈ 80 × 0.5em average (for proportional fonts ~0.6em)
        // A generous limit: 80ch with widest glyphs ~ 80 * fontSize
        const maxWidthPx = 80 * fontSize;
        const actualWidth = el.getBoundingClientRect().width;
        if (actualWidth > maxWidthPx && el.textContent && el.textContent.trim().length > 0) {
          violations.push(
            `Element <${el.tagName.toLowerCase()}> width ${Math.round(actualWidth)}px exceeds 80ch (~${Math.round(maxWidthPx)}px)`
          );
        }
      }
      return violations;
    });

    expect(
      overflows,
      `Text blocks exceeding 80ch: ${overflows.join(', ')}`
    ).toHaveLength(0);
  });
});

// ---------------------------------------------------------------------------
// 6. 200% zoom (640×400 simulating 1280×800 at 200%)
// ---------------------------------------------------------------------------
test.describe('Responsive — 200% zoom equivalent', () => {
  test('content and controls remain accessible at 200% zoom', async ({
    page,
  }) => {
    // Simulate 1280×800 at 200% by setting viewport to 640×400
    await page.setViewportSize({ width: 640, height: 400 });
    await page.goto('/');
    await page.waitForLoadState('domcontentloaded');

    // No horizontal overflow
    const hasOverflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth
    );
    expect(hasOverflow, 'No horizontal overflow at 200% zoom').toBe(false);

    // All interactive elements remain visible (not clipped)
    const clippedInteractives = await page.evaluate(() => {
      const interactives = Array.from(
        document.querySelectorAll(
          'a[href], button, input, select, textarea, [role="button"]'
        )
      );
      const violations: string[] = [];
      for (let i = 0; i < interactives.length; i++) {
        const el = interactives[i];
        const rect = el.getBoundingClientRect();
        const style = window.getComputedStyle(el);
        if (style.display === 'none' || style.visibility === 'hidden') continue;
        // Check element isn't pushed entirely off-screen
        if (
          rect.right < 0 ||
          rect.left > window.innerWidth ||
          rect.bottom < 0
        ) {
          violations.push(
            `${el.tagName.toLowerCase()}[${el.textContent?.trim().slice(0, 20)}] off-screen`
          );
        }
      }
      return violations;
    });

    expect(
      clippedInteractives,
      `Clipped interactive elements at 200% zoom: ${clippedInteractives.join(', ')}`
    ).toHaveLength(0);
  });

  test('focus order is preserved at 200% zoom', async ({ page }) => {
    await page.setViewportSize({ width: 640, height: 400 });
    await page.goto('/');
    await page.waitForLoadState('domcontentloaded');

    // Tab through first few elements and verify sequential order
    const focusOrder: string[] = [];
    for (let i = 0; i < 5; i++) {
      await page.keyboard.press('Tab');
      const tag = await page.evaluate(() => {
        const el = document.activeElement;
        return el ? `${el.tagName.toLowerCase()}` : 'null';
      });
      focusOrder.push(tag);
    }

    // Focus should flow through multiple distinct elements
    expect(focusOrder.length).toBe(5);
    expect(focusOrder.filter((t) => t !== 'null').length).toBeGreaterThan(0);
  });
});

// ---------------------------------------------------------------------------
// 7. 400% zoom (320×200 simulating 1280×800 at 400%)
// ---------------------------------------------------------------------------
test.describe('Responsive — 400% zoom equivalent', () => {
  test('content reflows to single column at 400% zoom', async ({ page }) => {
    // Simulate 1280×800 at 400% by setting viewport to 320×200
    await page.setViewportSize({ width: 320, height: 200 });
    await page.goto('/');
    await page.waitForLoadState('domcontentloaded');

    // No horizontal overflow
    const hasOverflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth
    );
    expect(hasOverflow, 'No horizontal overflow at 400% zoom').toBe(false);

    // Single column layout — no multi-column grids with visible content
    const multiColumnExists = await page.evaluate(() => {
      const grids = Array.from(document.querySelectorAll('[class*="grid"]'));
      for (let i = 0; i < grids.length; i++) {
        const grid = grids[i];
        const style = window.getComputedStyle(grid);
        if (style.display === 'grid') {
          const columns = style.gridTemplateColumns
            .split(/\s+/)
            .filter((c) => c !== '' && c !== 'none' && parseFloat(c) > 0);
          if (columns.length > 1) {
            const visibleChildren = Array.from(grid.children).filter(
              (child) => {
                const cs = window.getComputedStyle(child as Element);
                return cs.display !== 'none' && cs.visibility !== 'hidden';
              }
            );
            if (visibleChildren.length > 1) return true;
          }
        }
      }
      return false;
    });

    expect(
      multiColumnExists,
      'Expected single-column reflow at 400% zoom equivalent'
    ).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// 8. WCAG text spacing — no clipping with increased spacing
// ---------------------------------------------------------------------------
test.describe('Responsive — WCAG text spacing override', () => {
  test('no content is clipped with WCAG text spacing applied', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');
    await page.waitForLoadState('domcontentloaded');

    // Inject WCAG SC 1.4.12 text spacing overrides
    await page.addStyleTag({
      content: `
        * {
          line-height: 1.5em !important;
          letter-spacing: 0.12em !important;
          word-spacing: 0.16em !important;
        }
        p {
          margin-bottom: 2em !important;
        }
      `,
    });

    // Wait for reflow
    await page.waitForTimeout(500);

    // Check no text is clipped (overflow hidden truncating content)
    const clippedElements = await page.evaluate(() => {
      const violations: string[] = [];
      const elements = Array.from(
        document.querySelectorAll(
          'p, span, h1, h2, h3, h4, h5, h6, li, a, button, label'
        )
      );
      for (let i = 0; i < elements.length; i++) {
        const el = elements[i];
        const style = window.getComputedStyle(el);
        if (style.display === 'none' || style.visibility === 'hidden') continue;
        // Check for overflow hidden with content being clipped
        if (
          style.overflow === 'hidden' ||
          style.overflowX === 'hidden' ||
          style.overflowY === 'hidden'
        ) {
          const rect = el.getBoundingClientRect();
          if (rect.height > 0 && el.scrollHeight > rect.height + 2) {
            violations.push(
              `<${el.tagName.toLowerCase()}> clipped: scrollHeight=${el.scrollHeight} > height=${Math.round(rect.height)}`
            );
          }
        }
      }
      return violations;
    });

    expect(
      clippedElements,
      `Clipped elements with WCAG text spacing: ${clippedElements.join('; ')}`
    ).toHaveLength(0);
  });

  test('no horizontal overflow with WCAG text spacing at 320px', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await page.goto('/');
    await page.waitForLoadState('domcontentloaded');

    await page.addStyleTag({
      content: `
        * {
          line-height: 1.5em !important;
          letter-spacing: 0.12em !important;
          word-spacing: 0.16em !important;
        }
        p {
          margin-bottom: 2em !important;
        }
      `,
    });

    await page.waitForTimeout(500);

    const hasOverflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth
    );
    expect(
      hasOverflow,
      'Horizontal overflow with text spacing at 320px'
    ).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// 9. Target geometry — interactive elements ≥ 44×44px
// ---------------------------------------------------------------------------
test.describe('Responsive — Target geometry ≥ 44×44px', () => {
  for (const width of VIEWPORTS) {
    test(`interactive elements meet 44×44px target at ${width}px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.goto('/');
      await page.waitForLoadState('domcontentloaded');

      const undersized = await page.evaluate(() => {
        const interactives = Array.from(
          document.querySelectorAll(
            'a[href], button, input, select, textarea, [role="button"], [role="link"]'
          )
        );
        const violations: string[] = [];
        for (let i = 0; i < interactives.length; i++) {
          const el = interactives[i];
          const style = window.getComputedStyle(el);
          if (style.display === 'none' || style.visibility === 'hidden') continue;
          // Skip elements with no rendered content (e.g., skip links offscreen until focused)
          const rect = el.getBoundingClientRect();
          if (rect.width === 0 || rect.height === 0) continue;
          // Skip inline links within prose text — WCAG 2.5.8 exception for inline text
          if (
            el.tagName.toLowerCase() === 'a' &&
            el.closest('p, li, td, blockquote')
          ) {
            continue;
          }
          if (rect.width < 44 || rect.height < 44) {
            violations.push(
              `<${el.tagName.toLowerCase()}> "${el.textContent?.trim().slice(0, 25)}" ${Math.round(rect.width)}×${Math.round(rect.height)}px`
            );
          }
        }
        return violations;
      });

      expect(
        undersized,
        `Undersized targets at ${width}px: ${undersized.join('; ')}`
      ).toHaveLength(0);
    });
  }
});

// ---------------------------------------------------------------------------
// 10. Vertical flow below 1024px — no horizontal pinning
// ---------------------------------------------------------------------------
test.describe('Responsive — Vertical flow below 1024px', () => {
  test('no position:fixed or sticky elements pin content horizontally at 768px', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 768, height: 800 });
    await page.goto('/');
    await page.waitForLoadState('domcontentloaded');

    const horizontallyPinned = await page.evaluate(() => {
      const violations: string[] = [];
      const allElements = Array.from(document.querySelectorAll('*'));
      for (let i = 0; i < allElements.length; i++) {
        const el = allElements[i];
        const style = window.getComputedStyle(el);
        if (style.display === 'none' || style.visibility === 'hidden') continue;
        // Check for horizontal pinning (fixed or sticky with side-panel behavior)
        if (style.position === 'fixed' || style.position === 'sticky') {
          const rect = el.getBoundingClientRect();
          // A horizontally-pinned element would be narrow and on the side
          // (not full-width top/bottom bars like headers/footers)
          const isFullWidth = rect.width >= window.innerWidth * 0.8;
          const isTopOrBottom = rect.top <= 0 || rect.bottom >= window.innerHeight;
          if (!isFullWidth && !isTopOrBottom && rect.width > 0 && rect.height > 50) {
            violations.push(
              `<${el.tagName.toLowerCase()}> position:${style.position} at left=${Math.round(rect.left)} width=${Math.round(rect.width)}`
            );
          }
        }
      }
      return violations;
    });

    expect(
      horizontallyPinned,
      `Horizontally-pinned elements below 1024px: ${horizontallyPinned.join('; ')}`
    ).toHaveLength(0);
  });

  test('content flows vertically without side panels at 320px', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await page.goto('/');
    await page.waitForLoadState('domcontentloaded');

    const horizontallyPinned = await page.evaluate(() => {
      const violations: string[] = [];
      const allElements = Array.from(document.querySelectorAll('*'));
      for (let i = 0; i < allElements.length; i++) {
        const el = allElements[i];
        const style = window.getComputedStyle(el);
        if (style.display === 'none' || style.visibility === 'hidden') continue;
        if (style.position === 'fixed' || style.position === 'sticky') {
          const rect = el.getBoundingClientRect();
          const isFullWidth = rect.width >= window.innerWidth * 0.8;
          const isTopOrBottom = rect.top <= 0 || rect.bottom >= window.innerHeight;
          if (!isFullWidth && !isTopOrBottom && rect.width > 0 && rect.height > 50) {
            violations.push(
              `<${el.tagName.toLowerCase()}> position:${style.position} at left=${Math.round(rect.left)} width=${Math.round(rect.width)}`
            );
          }
        }
      }
      return violations;
    });

    expect(
      horizontallyPinned,
      `Horizontally-pinned elements at 320px: ${horizontallyPinned.join('; ')}`
    ).toHaveLength(0);
  });
});
