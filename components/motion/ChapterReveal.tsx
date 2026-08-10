"use client";

import { useEffect, useRef } from "react";
import { useMotionCapabilities } from "@/lib/motion/useMotionCapabilities";
import { useResourceRegistry } from "@/lib/motion/useResourceRegistry";
import {
  CHAPTER_REVEAL_DURATION,
  CHAPTER_REVEAL_STAGGER,
  CHAPTER_MEDIA_SCALE,
  CHAPTER_PARALLAX_PERCENT,
} from "@/lib/motion/timing";

/**
 * ChapterReveal enhances already-visible server-rendered chapter content
 * with restrained GSAP scroll-triggered reveals.
 *
 * Behavior:
 * - Only activates in "full" motion mode (not reduced/static)
 * - Lazily imports GSAP + ScrollTrigger
 * - On failure: removes data-reveal markers, content stays visible
 * - Reveals run once only (no re-trigger on scroll back)
 * - Animates only transform + opacity (never layout properties)
 * - Scale ≤1.02, parallax ≤5%, stagger 40–90ms reading order
 * - NO horizontal pinning
 * - Cleans up via gsap.context().revert() on unmount
 */

interface ChapterRevealProps {
  children: React.ReactNode;
  /** Optional className for the wrapper */
  className?: string;
}

const REVEAL_ATTR = "data-reveal";
const MEDIA_ATTR = "data-reveal-media";
const PARALLAX_ATTR = "data-reveal-parallax";

export function ChapterReveal({ children, className }: ChapterRevealProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const capabilities = useMotionCapabilities();
  const registry = useResourceRegistry();

  useEffect(() => {
    // Only enhance in full motion mode after initialization
    if (!capabilities.initialized || capabilities.mode !== "full") return;

    const container = containerRef.current;
    if (!container) return;

    let gsapContext: { revert: () => void } | null = null;
    let deregister: (() => void) | null = null;

    async function initReveals() {
      try {
        // Lazy import GSAP and ScrollTrigger
        const [gsapModule, scrollTriggerModule] = await Promise.all([
          import("gsap"),
          import("gsap/ScrollTrigger"),
        ]);

        const gsap = gsapModule.default || gsapModule;
        const ScrollTrigger =
          scrollTriggerModule.ScrollTrigger || scrollTriggerModule.default;

        if (!gsap || !ScrollTrigger) {
          throw new Error("GSAP modules not available");
        }

        gsap.registerPlugin(ScrollTrigger);

        // Ensure IntersectionObserver is available (ScrollTrigger uses it)
        if (typeof IntersectionObserver === "undefined") {
          throw new Error("IntersectionObserver not available");
        }

        // Create GSAP context scoped to container for clean teardown
        gsapContext = gsap.context(() => {
          // Reveal targets: elements with data-reveal attribute
          const revealElements = container!.querySelectorAll<HTMLElement>(
            `[${REVEAL_ATTR}]`,
          );

          if (revealElements.length === 0) return;

          // Group elements by parent for reading-order stagger
          const groups = groupByParent(revealElements);

          groups.forEach((group) => {
            // Standard reveal: opacity + translateY
            gsap.set(group, {
              opacity: 0,
              y: 20,
            });

            gsap.to(group, {
              opacity: 1,
              y: 0,
              duration: CHAPTER_REVEAL_DURATION,
              stagger: CHAPTER_REVEAL_STAGGER,
              ease: "power2.out",
              scrollTrigger: {
                trigger: group[0],
                start: "top 85%",
                once: true,
              },
            });
          });

          // Media reveals: add subtle scale
          const mediaElements = container!.querySelectorAll<HTMLElement>(
            `[${MEDIA_ATTR}]`,
          );

          if (mediaElements.length > 0) {
            gsap.set(mediaElements, {
              opacity: 0,
              y: 20,
              scale: 1 / CHAPTER_MEDIA_SCALE, // Start slightly smaller
            });

            gsap.to(mediaElements, {
              opacity: 1,
              y: 0,
              scale: 1,
              duration: CHAPTER_REVEAL_DURATION * 1.2, // Slightly longer for media
              stagger: CHAPTER_REVEAL_STAGGER,
              ease: "power2.out",
              scrollTrigger: {
                trigger: mediaElements[0],
                start: "top 85%",
                once: true,
              },
            });
          }

          // Parallax backgrounds: max 5% of element height
          const parallaxElements = container!.querySelectorAll<HTMLElement>(
            `[${PARALLAX_ATTR}]`,
          );

          parallaxElements.forEach((el) => {
            const distance = el.offsetHeight * CHAPTER_PARALLAX_PERCENT;

            gsap.fromTo(
              el,
              { y: -distance },
              {
                y: distance,
                ease: "none",
                scrollTrigger: {
                  trigger: el,
                  start: "top bottom",
                  end: "bottom top",
                  scrub: true,
                },
              },
            );
          });
        }, container!);

        // Register with ResourceRegistry for lifecycle management
        deregister = registry.register({
          kind: "timeline",
          dispose() {
            gsapContext?.revert();
          },
        });
      } catch {
        // On failure: remove enhancement markers, content stays in final state
        removeRevealMarkers(container!);
      }
    }

    initReveals();

    return () => {
      // Cleanup on unmount
      if (gsapContext) {
        gsapContext.revert();
      }
      if (deregister) {
        deregister();
      }
    };
  }, [capabilities.initialized, capabilities.mode, registry]);

  return (
    <div ref={containerRef} className={className}>
      {children}
    </div>
  );
}

/**
 * Groups NodeList elements by their parent for reading-order stagger.
 */
function groupByParent(elements: NodeListOf<HTMLElement>): HTMLElement[][] {
  const map = new Map<Element | null, HTMLElement[]>();

  elements.forEach((el) => {
    const parent = el.parentElement;
    const existing = map.get(parent);
    if (existing) {
      existing.push(el);
    } else {
      map.set(parent, [el]);
    }
  });

  return Array.from(map.values());
}

/**
 * On initialization failure, remove all reveal data attributes
 * so content stays in its final visible state without any
 * un-triggered enhancement markers.
 */
function removeRevealMarkers(container: HTMLElement): void {
  const allMarked = container.querySelectorAll<HTMLElement>(
    `[${REVEAL_ATTR}], [${MEDIA_ATTR}], [${PARALLAX_ATTR}]`,
  );

  allMarked.forEach((el) => {
    el.removeAttribute(REVEAL_ATTR);
    el.removeAttribute(MEDIA_ATTR);
    el.removeAttribute(PARALLAX_ATTR);
  });
}
