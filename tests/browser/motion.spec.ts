import { test, expect } from './test';

// ---------------------------------------------------------------------------
// Motion timing, ownership, and control-state browser tests
//
// Requirements: 5.7, 7.1–7.8, 8.3, 8.10, 11.11
// All tests run in full-motion mode (prefers-reduced-motion NOT set).
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// 1. Route enter timing — transitions complete within 300–700ms
// ---------------------------------------------------------------------------

test.describe('Route enter timing', () => {
  test('route enter animation completes within 300–700ms', async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });

    // Navigate to /work and measure the entering panel's animation duration
    const duration = await page.evaluate(async () => {
      return new Promise<number>((resolve) => {
        const start = performance.now();

        const workLink = document.querySelector('a[href="/work"]');
        if (!workLink) {
          resolve(-1);
          return;
        }
        (workLink as HTMLElement).click();

        // Poll for the entering motion div to reach opacity 1
        const poll = () => {
          const motionDivs = Array.from(
            document.querySelectorAll<HTMLElement>('[style*="will-change"]'),
          );
          for (let i = 0; i < motionDivs.length; i++) {
            const div = motionDivs[i];
            const computedOpacity = parseFloat(
              window.getComputedStyle(div).opacity,
            );
            if (computedOpacity >= 0.99 && !div.hasAttribute('aria-hidden')) {
              resolve(performance.now() - start);
              return;
            }
          }
          if (performance.now() - start > 2000) {
            resolve(performance.now() - start);
            return;
          }
          requestAnimationFrame(poll);
        };
        requestAnimationFrame(poll);
      });
    });

    // Enter duration should be within 300–700ms (with measurement tolerance)
    expect(duration).toBeGreaterThanOrEqual(250);
    expect(duration).toBeLessThanOrEqual(800);
  });
});

// ---------------------------------------------------------------------------
// 2. Route exit timing — exit completes within 400ms, doesn't block activation
// ---------------------------------------------------------------------------

test.describe('Route exit timing', () => {
  test('exit animation does not block route activation', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' });

    const timing = await page.evaluate(async () => {
      return new Promise<{ urlChangeTime: number; exitPanelInert: boolean }>(
        (resolve) => {
          const start = performance.now();

          const workLink = document.querySelector('a[href="/work"]');
          if (!workLink) {
            resolve({ urlChangeTime: -1, exitPanelInert: false });
            return;
          }
          (workLink as HTMLElement).click();

          const poll = () => {
            if (window.location.pathname === '/work') {
              const exitingPanels = document.querySelectorAll(
                '[aria-hidden="true"][inert]',
              );
              resolve({
                urlChangeTime: performance.now() - start,
                exitPanelInert: exitingPanels.length > 0,
              });
              return;
            }
            if (performance.now() - start > 2000) {
              resolve({ urlChangeTime: performance.now() - start, exitPanelInert: false });
              return;
            }
            requestAnimationFrame(poll);
          };
          requestAnimationFrame(poll);
        },
      );
    });

    // Route activation should not wait for exit to finish
    expect(timing.urlChangeTime).toBeLessThanOrEqual(500);
  });

  test('exit animation completes within 400ms', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' });

    const exitDuration = await page.evaluate(async () => {
      return new Promise<number>((resolve) => {
        const existingPanels = Array.from(
          document.querySelectorAll<HTMLElement>('[style*="will-change"]'),
        );
        const panelSet = new Set(existingPanels);

        const start = performance.now();
        const aboutLink = document.querySelector('a[href="/about"]');
        if (!aboutLink) {
          resolve(-1);
          return;
        }
        (aboutLink as HTMLElement).click();

        const poll = () => {
          let stillPresent = false;
          panelSet.forEach((panel) => {
            if (document.contains(panel)) {
              stillPresent = true;
            }
          });
          if (!stillPresent) {
            resolve(performance.now() - start);
            return;
          }
          if (performance.now() - start > 2000) {
            resolve(performance.now() - start);
            return;
          }
          requestAnimationFrame(poll);
        };
        requestAnimationFrame(poll);
      });
    });

    // Exit should complete within 400ms (with tolerance)
    expect(exitDuration).toBeLessThanOrEqual(500);
  });
});

// ---------------------------------------------------------------------------
// 3. Chapter reveal — sections become visible within 400–800ms
// ---------------------------------------------------------------------------

test.describe('Chapter reveal', () => {
  test('reveal elements reach full opacity within 400–800ms', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' });
    await page.waitForTimeout(500);

    const revealTiming = await page.evaluate(async () => {
      const revealElements = Array.from(
        document.querySelectorAll<HTMLElement>('[data-reveal]'),
      );
      if (revealElements.length === 0) {
        return { found: false, duration: 0 };
      }

      // Find a reveal element that is currently hidden (opacity < 1)
      let target: HTMLElement | null = null;
      for (let i = 0; i < revealElements.length; i++) {
        const opacity = parseFloat(window.getComputedStyle(revealElements[i]).opacity);
        if (opacity < 0.5) {
          target = revealElements[i];
          break;
        }
      }

      if (!target) {
        return { found: true, duration: 0 };
      }

      // Scroll target into view to trigger reveal
      const start = performance.now();
      target.scrollIntoView({ behavior: 'instant', block: 'center' });

      const measuredTarget = target;
      return new Promise<{ found: boolean; duration: number }>((resolve) => {
        const poll = () => {
          const opacity = parseFloat(window.getComputedStyle(measuredTarget).opacity);
          if (opacity >= 0.95) {
            resolve({ found: true, duration: performance.now() - start });
            return;
          }
          if (performance.now() - start > 2000) {
            resolve({ found: true, duration: performance.now() - start });
            return;
          }
          requestAnimationFrame(poll);
        };
        requestAnimationFrame(poll);
      });
    });

    if (revealTiming.found && revealTiming.duration > 0) {
      expect(revealTiming.duration).toBeGreaterThanOrEqual(350);
      expect(revealTiming.duration).toBeLessThanOrEqual(900);
    }
  });
});

// ---------------------------------------------------------------------------
// 4. Stagger — related items appear with 40–90ms spacing
// ---------------------------------------------------------------------------

test.describe('Stagger timing', () => {
  test('staggered reveal items have 40–90ms spacing', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' });
    await page.waitForTimeout(500);

    const staggerResult = await page.evaluate(async () => {
      const revealElements = Array.from(
        document.querySelectorAll<HTMLElement>('[data-reveal]'),
      );
      if (revealElements.length < 2) {
        return { measurable: false, gaps: [] as number[] };
      }

      // Group by parent
      const groups = new Map<Element | null, HTMLElement[]>();
      revealElements.forEach((el) => {
        const parent = el.parentElement;
        const existing = groups.get(parent);
        if (existing) {
          existing.push(el);
        } else {
          groups.set(parent, [el]);
        }
      });

      // Find a group with 2+ hidden elements
      let targetGroup: HTMLElement[] | null = null;
      const groupEntries = Array.from(groups.values());
      for (let g = 0; g < groupEntries.length; g++) {
        const group = groupEntries[g];
        if (group.length >= 2) {
          let hiddenCount = 0;
          group.forEach((el: HTMLElement) => {
            if (parseFloat(window.getComputedStyle(el).opacity) < 0.5) {
              hiddenCount++;
            }
          });
          if (hiddenCount >= 2) {
            targetGroup = group;
            break;
          }
        }
      }

      if (!targetGroup) {
        return { measurable: false, gaps: [] as number[] };
      }

      const measuredGroup = targetGroup;
      // Scroll to trigger the stagger
      measuredGroup[0].scrollIntoView({ behavior: 'instant', block: 'center' });

      // Record when each element becomes visible
      const appearTimes: number[] = [];
      const start = performance.now();
      const appeared = new Set<number>();

      return new Promise<{ measurable: boolean; gaps: number[] }>((resolve) => {
        const poll = () => {
          for (let i = 0; i < measuredGroup.length; i++) {
            if (appeared.has(i)) continue;
            const opacity = parseFloat(
              window.getComputedStyle(measuredGroup[i]).opacity,
            );
            if (opacity > 0.1) {
              appeared.add(i);
              appearTimes[i] = performance.now() - start;
            }
          }

          if (appeared.size === measuredGroup.length) {
            const gaps: number[] = [];
            for (let i = 1; i < appearTimes.length; i++) {
              gaps.push(appearTimes[i] - appearTimes[i - 1]);
            }
            resolve({ measurable: true, gaps });
            return;
          }
          if (performance.now() - start > 3000) {
            const gaps: number[] = [];
            for (let i = 1; i < appearTimes.length; i++) {
              if (appearTimes[i] !== undefined && appearTimes[i - 1] !== undefined) {
                gaps.push(appearTimes[i] - appearTimes[i - 1]);
              }
            }
            resolve({ measurable: gaps.length > 0, gaps });
            return;
          }
          requestAnimationFrame(poll);
        };
        requestAnimationFrame(poll);
      });
    });

    if (staggerResult.measurable && staggerResult.gaps.length > 0) {
      for (const gap of staggerResult.gaps) {
        // Each stagger gap should be approximately 40–90ms (with frame-timing tolerance)
        expect(gap).toBeGreaterThanOrEqual(20);
        expect(gap).toBeLessThanOrEqual(120);
      }
    }
  });
});

// ---------------------------------------------------------------------------
// 5. Control feedback — hover/focus/press states complete within 120–260ms
// ---------------------------------------------------------------------------

test.describe('Control feedback timing', () => {
  test('button hover transition completes within 120–260ms', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' });

    const feedbackDuration = await page.evaluate(() => {
      const controls = Array.from(
        document.querySelectorAll<HTMLElement>('button, a[href], [role="button"]'),
      );

      // Find a control with a CSS transition
      let target: HTMLElement | null = null;
      for (let i = 0; i < controls.length; i++) {
        const style = window.getComputedStyle(controls[i]);
        const duration = style.transitionDuration;
        if (duration && duration !== '0s') {
          target = controls[i];
          break;
        }
      }

      if (!target) return { found: false, duration: 0 };

      const style = window.getComputedStyle(target);
      const durationStr = style.transitionDuration;
      const allDurations = durationStr.split(',').map((d: string) => {
        const trimmed = d.trim();
        if (trimmed.endsWith('ms')) return parseFloat(trimmed);
        return parseFloat(trimmed) * 1000;
      });
      const durationMs = Math.max(...allDurations);

      return { found: true, duration: durationMs };
    });

    if (feedbackDuration.found) {
      expect(feedbackDuration.duration).toBeGreaterThanOrEqual(120);
      expect(feedbackDuration.duration).toBeLessThanOrEqual(260);
    }
  });

  test('focus state transition is within 120–260ms', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' });

    await page.keyboard.press('Tab'); // skip link
    await page.keyboard.press('Tab'); // first interactive control

    const transitionDuration = await page.evaluate(() => {
      const focused = document.activeElement as HTMLElement;
      if (!focused) return -1;

      const style = window.getComputedStyle(focused);
      const durationStr = style.transitionDuration;
      if (!durationStr || durationStr === '0s') return 0;

      const allDurations = durationStr.split(',').map((d: string) => {
        const trimmed = d.trim();
        if (trimmed.endsWith('ms')) return parseFloat(trimmed);
        return parseFloat(trimmed) * 1000;
      });
      return Math.max(...allDurations);
    });

    if (transitionDuration > 0) {
      expect(transitionDuration).toBeGreaterThanOrEqual(120);
      expect(transitionDuration).toBeLessThanOrEqual(260);
    }
  });
});

// ---------------------------------------------------------------------------
// 6. Media scale — hover scale on project media doesn't exceed 1.02
// ---------------------------------------------------------------------------

test.describe('Media scale', () => {
  test('project media hover scale does not exceed 1.02', async ({ page }) => {
    await page.goto('/work', { waitUntil: 'networkidle' });

    const mediaElements = page.locator('.media-frame, [data-reveal-media]');
    const count = await mediaElements.count();

    if (count === 0) return;

    for (let i = 0; i < Math.min(count, 3); i++) {
      const element = mediaElements.nth(i);
      const box = await element.boundingBox();
      if (!box) continue;

      await element.hover();
      await page.waitForTimeout(300);

      const scale = await element.evaluate((el) => {
        const style = window.getComputedStyle(el);
        const transform = style.transform;
        if (!transform || transform === 'none') return 1;

        const matrixMatch = transform.match(
          /matrix\(([^)]+)\)|matrix3d\(([^)]+)\)/,
        );
        if (!matrixMatch) return 1;

        const values = (matrixMatch[1] || matrixMatch[2])
          .split(',')
          .map((v: string) => parseFloat(v.trim()));

        // For matrix(a, b, c, d, tx, ty), scaleX = a, scaleY = d
        if (values.length === 6) {
          return Math.max(values[0], values[3]);
        }
        // For matrix3d, scaleX = [0], scaleY = [5]
        if (values.length === 16) {
          return Math.max(values[0], values[5]);
        }
        return 1;
      });

      expect(scale).toBeLessThanOrEqual(1.02 + 0.001);
    }
  });
});

// ---------------------------------------------------------------------------
// 7. Parallax — scroll-linked displacement is ≤5% of element dimension
// ---------------------------------------------------------------------------

test.describe('Parallax bounds', () => {
  test('parallax displacement does not exceed 5% of element height', async ({
    page,
  }) => {
    await page.goto('/', { waitUntil: 'networkidle' });
    await page.waitForTimeout(500);

    const parallaxResult = await page.evaluate(async () => {
      const parallaxElements = Array.from(
        document.querySelectorAll<HTMLElement>('[data-reveal-parallax]'),
      );
      if (parallaxElements.length === 0) {
        return { found: false, maxDisplacementPercent: 0 };
      }

      let maxDisplacementPercent = 0;

      for (let i = 0; i < parallaxElements.length; i++) {
        const el = parallaxElements[i];
        const height = el.offsetHeight;
        if (height === 0) continue;

        const getTranslateY = (element: HTMLElement): number => {
          const style = window.getComputedStyle(element);
          const transform = style.transform;
          if (!transform || transform === 'none') return 0;
          const match = transform.match(/matrix\(([^)]+)\)/);
          if (!match) return 0;
          const values = match[1].split(',').map((v: string) => parseFloat(v.trim()));
          return values.length >= 6 ? values[5] : 0;
        };

        el.scrollIntoView({ behavior: 'instant', block: 'start' });
        await new Promise((r) => requestAnimationFrame(r));

        const translateY = getTranslateY(el);
        const displacementPercent = (Math.abs(translateY) / height) * 100;
        maxDisplacementPercent = Math.max(maxDisplacementPercent, displacementPercent);
      }

      return { found: true, maxDisplacementPercent };
    });

    if (parallaxResult.found) {
      expect(parallaxResult.maxDisplacementPercent).toBeLessThanOrEqual(5.5);
    }
  });
});

// ---------------------------------------------------------------------------
// 8. One owner — no element has competing animation owners
// ---------------------------------------------------------------------------

test.describe('One animation owner', () => {
  test('no element has multiple active animations on the same property', async ({
    page,
  }) => {
    await page.goto('/', { waitUntil: 'networkidle' });
    await page.waitForTimeout(1000);

    const conflicts = await page.evaluate(() => {
      const allAnimated = Array.from(
        document.querySelectorAll<HTMLElement>(
          '[style*="will-change"], [style*="transform"], [style*="opacity"]',
        ),
      );
      const issues: string[] = [];

      for (let i = 0; i < allAnimated.length; i++) {
        const el = allAnimated[i];
        const animations = el.getAnimations();
        if (animations.length <= 1) continue;

        const propertyOwners: Record<string, number> = {};
        for (let a = 0; a < animations.length; a++) {
          const anim = animations[a];
          if (anim.playState !== 'running') continue;
          const effect = anim.effect as KeyframeEffect | null;
          if (!effect) continue;
          const keyframes = effect.getKeyframes();
          for (let k = 0; k < keyframes.length; k++) {
            const kf = keyframes[k];
            const props = Object.keys(kf);
            for (let p = 0; p < props.length; p++) {
              const prop = props[p];
              if (prop === 'offset' || prop === 'composite' || prop === 'easing')
                continue;
              propertyOwners[prop] = (propertyOwners[prop] ?? 0) + 1;
            }
          }
        }

        const propKeys = Object.keys(propertyOwners);
        for (let p = 0; p < propKeys.length; p++) {
          const prop = propKeys[p];
          if (propertyOwners[prop] > 1) {
            const tag = el.tagName.toLowerCase();
            const id = el.id ? `#${el.id}` : '';
            const cls = el.className
              ? `.${String(el.className).split(' ')[0]}`
              : '';
            issues.push(`${tag}${id}${cls}: ${propertyOwners[prop]} owners on "${prop}"`);
          }
        }
      }

      return issues;
    });

    expect(
      conflicts,
      `Animation ownership conflicts found: ${conflicts.join('; ')}`,
    ).toEqual([]);
  });
});

// ---------------------------------------------------------------------------
// 9. Compositor properties — animations use only transform/opacity
// ---------------------------------------------------------------------------

test.describe('Compositor-only properties', () => {
  test('no animations target layout properties (width/height/margin/top/left)', async ({
    page,
  }) => {
    await page.goto('/', { waitUntil: 'networkidle' });

    // Navigate to trigger route transition animations
    await page.locator('a[href="/work"]').click();
    await page.waitForTimeout(200);

    const layoutAnimations = await page.evaluate(() => {
      const LAYOUT_PROPERTIES: Record<string, boolean> = {
        width: true,
        height: true,
        margin: true,
        marginTop: true,
        marginRight: true,
        marginBottom: true,
        marginLeft: true,
        padding: true,
        paddingTop: true,
        paddingRight: true,
        paddingBottom: true,
        paddingLeft: true,
        top: true,
        right: true,
        bottom: true,
        left: true,
        borderWidth: true,
        fontSize: true,
      };

      const issues: string[] = [];
      const allElements = Array.from(document.querySelectorAll('*'));

      for (let i = 0; i < allElements.length; i++) {
        const el = allElements[i] as HTMLElement;
        const animations = el.getAnimations();
        for (let a = 0; a < animations.length; a++) {
          const effect = animations[a].effect as KeyframeEffect | null;
          if (!effect) continue;
          const keyframes = effect.getKeyframes();
          for (let k = 0; k < keyframes.length; k++) {
            const kf = keyframes[k];
            const props = Object.keys(kf);
            for (let p = 0; p < props.length; p++) {
              const prop = props[p];
              if (prop === 'offset' || prop === 'composite' || prop === 'easing')
                continue;
              if (LAYOUT_PROPERTIES[prop]) {
                const tag = el.tagName?.toLowerCase() ?? 'unknown';
                issues.push(`${tag}: animates "${prop}"`);
              }
            }
          }
        }
      }

      return issues;
    });

    expect(
      layoutAnimations,
      `Layout-triggering animations found: ${layoutAnimations.join('; ')}`,
    ).toEqual([]);
  });
});

// ---------------------------------------------------------------------------
// 10. Final state on failure — content is visible if motion system fails
// ---------------------------------------------------------------------------

test.describe('Final state on failure', () => {
  test('content renders visible when motion system is blocked', async ({
    page,
  }) => {
    // Block GSAP from loading to simulate motion system failure
    await page.route('**/gsap**', (route) => route.abort());
    await page.route('**/ScrollTrigger**', (route) => route.abort());

    await page.goto('/', { waitUntil: 'networkidle' });
    await page.waitForTimeout(1000);

    const sectionsVisible = await page.evaluate(() => {
      const sections = Array.from(
        document.querySelectorAll<HTMLElement>('main section, [aria-labelledby]'),
      );
      const results: Array<{ id: string; visible: boolean }> = [];

      for (let i = 0; i < sections.length; i++) {
        const section = sections[i];
        const style = window.getComputedStyle(section);
        const opacity = parseFloat(style.opacity);
        const visibility = style.visibility;
        const display = style.display;

        results.push({
          id: section.id || section.getAttribute('aria-labelledby') || 'unnamed',
          visible: opacity > 0 && visibility !== 'hidden' && display !== 'none',
        });
      }
      return results;
    });

    for (const section of sectionsVisible) {
      expect(
        section.visible,
        `Section "${section.id}" should be visible when motion fails`,
      ).toBe(true);
    }
  });

  test('reveal-marked elements are visible when motion fails', async ({
    page,
  }) => {
    await page.route('**/gsap**', (route) => route.abort());
    await page.route('**/ScrollTrigger**', (route) => route.abort());

    await page.goto('/', { waitUntil: 'networkidle' });
    await page.waitForTimeout(1000);

    const revealState = await page.evaluate(() => {
      const stillMarked = document.querySelectorAll(
        '[data-reveal], [data-reveal-media], [data-reveal-parallax]',
      );

      const hiddenElements: string[] = [];
      const allElements = Array.from(
        document.querySelectorAll<HTMLElement>('main *'),
      );
      for (let i = 0; i < allElements.length; i++) {
        const el = allElements[i];
        const style = window.getComputedStyle(el);
        const opacity = parseFloat(style.opacity);
        if (
          opacity < 0.1 &&
          el.offsetHeight > 0 &&
          style.display !== 'none' &&
          !el.closest('[aria-hidden="true"]')
        ) {
          hiddenElements.push(
            `${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''}: opacity=${opacity}`,
          );
        }
      }

      return {
        markedCount: stillMarked.length,
        hiddenElements,
      };
    });

    expect(
      revealState.hiddenElements,
      `Elements stuck hidden after motion failure: ${revealState.hiddenElements.join('; ')}`,
    ).toEqual([]);
  });
});
