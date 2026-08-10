import { test, expect, type Page } from './test';

test.describe('Navigation — Skip Link', () => {
  test('skip link is first focusable element and moves focus to #main-content', async ({
    page,
  }) => {
    await page.goto('/');
    await page.keyboard.press('Tab');

    const focused = page.locator(':focus');
    await expect(focused).toHaveAttribute('href', '#main-content');
    await expect(focused).toHaveText('Skip to content');

    await page.keyboard.press('Enter');

    const mainFocused = page.locator(':focus');
    await expect(mainFocused).toHaveAttribute('id', 'main-content');
  });
});

test.describe('Navigation — Desktop Links', () => {
  test.use({ viewport: { width: 1280, height: 720 } });

  test('all 4 route links are visible in header nav at 1280px', async ({
    page,
  }) => {
    await page.goto('/');

    const nav = page.locator('nav[aria-label="Primary"]');
    await expect(nav).toBeVisible();

    const links = nav.locator('a');
    await expect(links).toHaveCount(4);

    const expectedLabels = ['Home', 'Work', 'About', 'Contact'];
    for (const label of expectedLabels) {
      await expect(nav.getByRole('link', { name: label })).toBeVisible();
    }
  });

  test('desktop nav links navigate to correct routes', async ({ page }) => {
    await page.goto('/');

    const nav = page.locator('nav[aria-label="Primary"]');

    await nav.getByRole('link', { name: 'Work' }).click();
    await expect(page).toHaveURL(/\/work/);

    await nav.getByRole('link', { name: 'About' }).click();
    await expect(page).toHaveURL(/\/about/);

    await nav.getByRole('link', { name: 'Contact' }).click();
    await expect(page).toHaveURL(/\/contact/);

    await nav.getByRole('link', { name: 'Home' }).click();
    await expect(page).toHaveURL(/\/$/);
  });
});

test.describe('Navigation — Mobile Menu Boundary', () => {
  test('at 767px nav links are hidden and menu trigger is present', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 767, height: 720 });
    await page.goto('/');

    const desktopNav = page.locator('nav[aria-label="Primary"]');
    await expect(desktopNav).toBeHidden();

    const trigger = page.getByRole('button', { name: 'Menu' });
    await expect(trigger).toBeVisible();
  });

  test('at 768px inline nav is shown and menu trigger is hidden', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 768, height: 720 });
    await page.goto('/');

    const desktopNav = page.locator('nav[aria-label="Primary"]');
    await expect(desktopNav).toBeVisible();

    const trigger = page.getByRole('button', { name: 'Menu' });
    await expect(trigger).toBeHidden();
  });
});

test.describe('Navigation — Menu Trigger ARIA', () => {
  test.use({ viewport: { width: 767, height: 720 } });

  test('menu trigger has aria-expanded, aria-controls, and accessible name', async ({
    page,
  }) => {
    await page.goto('/');

    const trigger = page.getByRole('button', { name: 'Menu' });
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');
    await expect(trigger).toHaveAttribute('aria-controls', 'mobile-menu');

    // Verify accessible name
    await expect(trigger).toHaveAccessibleName('Menu');

    // After opening
    await trigger.click();
    await expect(trigger).toHaveAttribute('aria-expanded', 'true');
    await expect(trigger).toHaveAccessibleName('Close menu');
  });
});

test.describe('Navigation — First-Control Focus', () => {
  test.use({ viewport: { width: 767, height: 720 } });

  test('opening menu moves focus to first navigation control inside', async ({
    page,
  }) => {
    await page.goto('/');

    const trigger = page.getByRole('button', { name: 'Menu' });
    await trigger.click();

    // Wait for dialog to appear
    const dialog = page.locator('[role="dialog"]');
    await expect(dialog).toBeVisible();

    // First focusable element inside should have focus
    const focused = page.locator(':focus');
    // The first focusable inside the dialog — either the close button or first link
    const firstFocusable = dialog.locator(
      'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
    ).first();
    const focusedId = await focused.evaluate((el) => el.tagName + '|' + el.textContent?.trim());
    const firstId = await firstFocusable.evaluate((el) => el.tagName + '|' + el.textContent?.trim());
    expect(focusedId).toBe(firstId);
  });
});

test.describe('Navigation — Focus Containment', () => {
  test.use({ viewport: { width: 767, height: 720 } });

  test('Tab wraps within open menu (forward containment)', async ({
    page,
  }) => {
    await page.goto('/');

    const trigger = page.getByRole('button', { name: 'Menu' });
    await trigger.click();

    const dialog = page.locator('[role="dialog"]');
    await expect(dialog).toBeVisible();

    // Get all focusable elements inside dialog
    const focusableCount = await dialog
      .locator('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])')
      .count();

    // Tab through all elements to reach the last, then one more Tab should wrap
    for (let i = 0; i < focusableCount; i++) {
      await page.keyboard.press('Tab');
    }

    // After tabbing past the last element, focus should wrap to the first
    const focused = page.locator(':focus');
    const firstFocusable = dialog
      .locator('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])')
      .first();

    const focusedText = await focused.evaluate((el) => el.textContent?.trim());
    const firstText = await firstFocusable.evaluate((el) => el.textContent?.trim());
    expect(focusedText).toBe(firstText);
  });

  test('Shift+Tab wraps within open menu (reverse containment)', async ({
    page,
  }) => {
    await page.goto('/');

    const trigger = page.getByRole('button', { name: 'Menu' });
    await trigger.click();

    const dialog = page.locator('[role="dialog"]');
    await expect(dialog).toBeVisible();

    // Focus is on the first element; Shift+Tab should wrap to last
    await page.keyboard.press('Shift+Tab');

    const focused = page.locator(':focus');
    const lastFocusable = dialog
      .locator('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])')
      .last();

    const focusedText = await focused.evaluate((el) => el.textContent?.trim());
    const lastText = await lastFocusable.evaluate((el) => el.textContent?.trim());
    expect(focusedText).toBe(lastText);
  });
});

test.describe('Navigation — Escape Close', () => {
  test.use({ viewport: { width: 767, height: 720 } });

  test('Escape closes menu and returns focus to trigger button', async ({
    page,
  }) => {
    await page.goto('/');

    const trigger = page.getByRole('button', { name: 'Menu' });
    await trigger.click();

    const dialog = page.locator('[role="dialog"]');
    await expect(dialog).toBeVisible();

    await page.keyboard.press('Escape');

    await expect(dialog).toBeHidden();

    // Focus should return to trigger
    const focused = page.locator(':focus');
    await expect(focused).toHaveAttribute('aria-controls', 'mobile-menu');
    await expect(focused).toHaveAttribute('aria-expanded', 'false');
  });
});

test.describe('Navigation — Close Before Navigation', () => {
  test.use({ viewport: { width: 767, height: 720 } });

  test('clicking a route link in the menu closes it before navigation', async ({
    page,
  }) => {
    await page.goto('/');

    const trigger = page.getByRole('button', { name: 'Menu' });
    await trigger.click();

    const dialog = page.locator('[role="dialog"]');
    await expect(dialog).toBeVisible();

    // Click a link that navigates to a different route
    const workLink = dialog.getByRole('link', { name: 'Work' });
    await workLink.click();

    // Dialog should close
    await expect(dialog).toBeHidden();

    // Navigation should complete
    await expect(page).toHaveURL(/\/work/);
  });
});

test.describe('Navigation — Focus Visibility', () => {
  test.use({ viewport: { width: 1280, height: 720 } });

  test('focus indicators are visible with 2px+ outline', async ({ page }) => {
    await page.goto('/');

    // Tab to the skip link first, then to nav links
    await page.keyboard.press('Tab'); // skip link
    await page.keyboard.press('Tab'); // site logo link

    const focused = page.locator(':focus');
    const outlineStyle = await focused.evaluate((el) => {
      const styles = window.getComputedStyle(el);
      return {
        outlineWidth: styles.outlineWidth,
        outlineStyle: styles.outlineStyle,
        boxShadow: styles.boxShadow,
      };
    });

    // Focus indicator should be visible (either outline ≥ 2px or box-shadow)
    const outlineWidth = parseFloat(outlineStyle.outlineWidth);
    const hasBoxShadow =
      outlineStyle.boxShadow !== 'none' && outlineStyle.boxShadow !== '';
    const hasOutline = outlineWidth >= 2 && outlineStyle.outlineStyle !== 'none';

    expect(
      hasOutline || hasBoxShadow,
      `Expected focus indicator (outline ≥2px or box-shadow). Got outline: ${outlineStyle.outlineWidth} ${outlineStyle.outlineStyle}, box-shadow: ${outlineStyle.boxShadow}`
    ).toBe(true);
  });

  test('focused element is not obscured by sticky header', async ({
    page,
  }) => {
    await page.goto('/');

    // Tab past the skip link into the page content
    await page.keyboard.press('Tab'); // skip link
    await page.keyboard.press('Enter'); // activate skip link to move to main
    await page.keyboard.press('Tab'); // first focusable in main

    const focused = page.locator(':focus');
    const isVisible = await focused.evaluate((el) => {
      const rect = el.getBoundingClientRect();
      const header = document.querySelector('header[role="banner"]');
      if (!header) return true;
      const headerRect = header.getBoundingClientRect();
      // Element's top should be below the header's bottom
      return rect.top >= headerRect.bottom || rect.bottom <= headerRect.top;
    });

    expect(
      isVisible,
      'Focused element should not be obscured by sticky header'
    ).toBe(true);
  });
});

test.describe('Navigation — Interactive Target Size', () => {
  test.use({ viewport: { width: 1280, height: 720 } });

  test('desktop nav links meet 44×44 minimum target size', async ({
    page,
  }) => {
    await page.goto('/');

    const nav = page.locator('nav[aria-label="Primary"]');
    const links = nav.locator('a');
    const count = await links.count();

    for (let i = 0; i < count; i++) {
      const link = links.nth(i);
      const box = await link.boundingBox();
      expect(box).not.toBeNull();
      expect(
        box!.width,
        `Link ${i} width should be ≥44px`
      ).toBeGreaterThanOrEqual(44);
      expect(
        box!.height,
        `Link ${i} height should be ≥44px`
      ).toBeGreaterThanOrEqual(44);
    }
  });

  test('mobile menu trigger meets 44×44 minimum target size', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 767, height: 720 });
    await page.goto('/');

    const trigger = page.getByRole('button', { name: 'Menu' });
    const box = await trigger.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.width).toBeGreaterThanOrEqual(44);
    expect(box!.height).toBeGreaterThanOrEqual(44);
  });
});
