"use client";

import { AnimatePresence, motion, type AnimationDefinition } from "framer-motion";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useCallback } from "react";
import {
  ROUTE_ENTER_DURATION,
  ROUTE_EXIT_DURATION,
  ROUTE_REDUCED_MOTION_DURATION,
} from "@/lib/motion/timing";
import { useMotionCapabilities } from "@/lib/motion/useMotionCapabilities";

/**
 * RouteTransitionShell
 *
 * Wraps page content to provide synchronous non-blocking route transitions.
 *
 * Key behaviors:
 * - Uses AnimatePresence mode="sync" so the entering route activates immediately
 *   (route activation NEVER waits for exit animation)
 * - Exit animation: ≤400ms, aria-hidden + inert + pointer-events:none on outgoing
 * - Enter animation: 300–700ms, opacity + translateY
 * - Focus moves to destination h1 immediately after route commit (not after animation)
 * - Single animation owner per CSS property (Framer owns route-level opacity + transform)
 * - Respects prefers-reduced-motion: skips or reduces to ≤100ms
 * - If motion fails to initialize, content renders in final state (no overlay)
 */
export function RouteTransitionShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const { mode, initialized } = useMotionCapabilities();
  const prevPathnameRef = useRef(pathname);

  // Focus h1 immediately after route commit (not after animation completes)
  useEffect(() => {
    if (pathname === prevPathnameRef.current) return;
    prevPathnameRef.current = pathname;

    // Use requestAnimationFrame to ensure DOM has committed the new route
    requestAnimationFrame(() => {
      const h1 = document.querySelector("h1");
      if (h1) {
        // Make h1 programmatically focusable if not already
        if (!h1.hasAttribute("tabindex")) {
          h1.setAttribute("tabindex", "-1");
        }
        h1.focus({ preventScroll: false });
      }
    });
  }, [pathname]);

  // If motion system hasn't initialized or is in static mode,
  // render content directly in its final state (no overlay/blocking)
  if (!initialized || mode === "static") {
    return <>{children}</>;
  }

  const isReduced = mode === "reduced";
  const enterDuration = isReduced
    ? ROUTE_REDUCED_MOTION_DURATION
    : ROUTE_ENTER_DURATION;
  const exitDuration = isReduced
    ? ROUTE_REDUCED_MOTION_DURATION
    : ROUTE_EXIT_DURATION;

  return (
    <AnimatePresence mode="sync">
      <RoutePanel
        key={pathname}
        enterDuration={enterDuration}
        exitDuration={exitDuration}
        isReduced={isReduced}
      >
        {children}
      </RoutePanel>
    </AnimatePresence>
  );
}

/**
 * RoutePanel handles the enter/exit animation for a single route.
 * On exit, it applies aria-hidden, inert, and pointer-events:none
 * to ensure the outgoing content is inaccessible during transition.
 *
 * Framer Motion's AnimatePresence keeps the exiting element mounted
 * while running its exit animation. We leverage the `onBeforeLayoutMeasure`
 * callback (fired before exit measurement) and the `exit` style prop to
 * ensure the exiting panel is fully inert from the moment it begins leaving.
 */
function RoutePanel({
  children,
  enterDuration,
  exitDuration,
  isReduced,
}: {
  children: React.ReactNode;
  enterDuration: number;
  exitDuration: number;
  isReduced: boolean;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const isExitingRef = useRef(false);

  // Apply inert + aria-hidden as soon as the exit animation begins.
  // onAnimationStart fires with the target definition — when opacity → 0
  // we know this panel is the outgoing one.
  const handleAnimationStart = useCallback(
    (definition: AnimationDefinition) => {
      if (isExitingRef.current) return; // Already marked

      const isExit =
        typeof definition === "object" &&
        definition !== null &&
        !Array.isArray(definition) &&
        "opacity" in definition &&
        (definition as Record<string, unknown>).opacity === 0;

      if (isExit) {
        isExitingRef.current = true;
        const el = containerRef.current;
        if (el) {
          el.setAttribute("aria-hidden", "true");
          el.setAttribute("inert", "");
        }
      }
    },
    [],
  );

  return (
    <motion.div
      ref={containerRef}
      initial={{ opacity: 0, y: isReduced ? 0 : 12 }}
      animate={{
        opacity: 1,
        y: 0,
        transition: {
          duration: enterDuration,
          ease: [0.25, 0.1, 0.25, 1],
        },
      }}
      exit={{
        opacity: 0,
        y: isReduced ? 0 : -8,
        pointerEvents: "none",
        transition: {
          duration: exitDuration,
          ease: [0.25, 0.1, 0.25, 1],
        },
      }}
      onAnimationStart={handleAnimationStart}
      style={{
        willChange: "opacity, transform",
        position: "relative",
      }}
    >
      {children}
    </motion.div>
  );
}
