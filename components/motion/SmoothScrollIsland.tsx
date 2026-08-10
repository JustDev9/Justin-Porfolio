"use client";

import { useEffect, useRef } from "react";
import { resolveMotionMode, isCoarsePointer } from "@/lib/motion/capabilities";
import {
  createResourceRegistry,
  type DisposableResource,
  type ResourceRegistry,
} from "@/lib/motion/resource-registry";

/**
 * SmoothScrollIsland — the SOLE smooth-scroll integration point.
 *
 * Initializes exactly ONE Lenis instance when ALL conditions are met:
 *   1. Full motion mode (not reduced-motion)
 *   2. Fine pointer (not coarse / touch)
 *   3. Lenis import + constructor succeed (no throw)
 *
 * Falls back to native scroll otherwise.
 *
 * Preserves:
 *   - Anchor navigation (hash links)
 *   - Focus scroll behavior
 *   - URL hash behavior
 *
 * Destroys Lenis on:
 *   - Component unmount (route cleanup)
 *   - Reduced motion activation (media query change)
 *   - Coarse pointer detection
 *   - Import/constructor failure
 *
 * Visibility handling:
 *   - Hidden: pause Lenis RAF loop
 *   - Visible: resume Lenis RAF loop
 */
export function SmoothScrollIsland() {
  const lenisRef = useRef<InstanceType<
    typeof import("@studio-freight/lenis").default
  > | null>(null);
  const registryRef = useRef<ResourceRegistry | null>(null);
  const deregisterRef = useRef<(() => void) | null>(null);
  const rafIdRef = useRef<number | null>(null);
  const pausedRef = useRef(false);

  useEffect(() => {
    // Guard: only initialize in full-motion + fine-pointer mode
    const mode = resolveMotionMode();
    const coarse = isCoarsePointer();

    if (mode !== "full" || coarse) {
      return;
    }

    let destroyed = false;
    const registry = createResourceRegistry();
    registryRef.current = registry;

    async function initLenis() {
      try {
        const LenisModule = await import("@studio-freight/lenis");
        const Lenis = LenisModule.default;

        // Check if already destroyed before constructor (race condition guard)
        if (destroyed) return;

        const instance = new Lenis({
          duration: 1.2,
          easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
          smoothWheel: true,
          // Preserve native anchor/focus/keyboard scroll behavior
          syncTouch: false,
          touchMultiplier: 0,
        });

        if (destroyed) {
          instance.destroy();
          return;
        }

        lenisRef.current = instance;

        // Register with ResourceRegistry as the sole "lenis" resource
        const resource: DisposableResource = {
          kind: "lenis",
          pause() {
            pausedRef.current = true;
            // Stop RAF loop — Lenis won't tick
          },
          resume() {
            pausedRef.current = false;
            // Restart RAF loop
            startRAF();
          },
          dispose() {
            stopRAF();
            instance.destroy();
            lenisRef.current = null;
          },
        };

        deregisterRef.current = registry.register(resource);

        // Start the animation frame loop
        startRAF();
      } catch (err) {
        // Import or constructor failure — native scroll remains active
        console.warn(
          "[SmoothScrollIsland] Lenis initialization failed, using native scroll:",
          err,
        );
      }
    }

    function startRAF() {
      // Cancel any existing loop before starting a new one
      stopRAF();
      function raf(time: number) {
        if (pausedRef.current || destroyed) return;
        lenisRef.current?.raf(time);
        rafIdRef.current = requestAnimationFrame(raf);
      }
      rafIdRef.current = requestAnimationFrame(raf);
    }

    function stopRAF() {
      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
    }

    // Visibility change: pause/resume RAF loop
    function handleVisibilityChange() {
      if (document.hidden) {
        pausedRef.current = true;
        stopRAF();
      } else {
        if (lenisRef.current && !destroyed) {
          pausedRef.current = false;
          startRAF();
        }
      }
    }

    // Reduced motion change: destroy Lenis if user enables reduced motion
    const reducedMotionQuery = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    );

    function handleReducedMotionChange(e: MediaQueryListEvent) {
      if (e.matches) {
        destroy();
      }
    }

    // Coarse pointer change: destroy Lenis if pointer becomes coarse
    const coarsePointerQuery = window.matchMedia("(pointer: coarse)");

    function handleCoarsePointerChange(e: MediaQueryListEvent) {
      if (e.matches) {
        destroy();
      }
    }

    function destroy() {
      destroyed = true;
      stopRAF();
      if (deregisterRef.current) {
        deregisterRef.current();
        deregisterRef.current = null;
      }
      if (lenisRef.current) {
        lenisRef.current.destroy();
        lenisRef.current = null;
      }
      registry.disposeAll();
      registryRef.current = null;
      // Remove listeners
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      reducedMotionQuery.removeEventListener("change", handleReducedMotionChange);
      coarsePointerQuery.removeEventListener("change", handleCoarsePointerChange);
    }

    // Attach listeners
    document.addEventListener("visibilitychange", handleVisibilityChange);
    reducedMotionQuery.addEventListener("change", handleReducedMotionChange);
    coarsePointerQuery.addEventListener("change", handleCoarsePointerChange);

    // Initialize
    initLenis();

    // Cleanup on unmount (route change)
    return () => {
      destroy();
    };
  }, []);

  // Renders nothing — this is a behavior-only island
  return null;
}
