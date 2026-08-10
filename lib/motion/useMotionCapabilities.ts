"use client";

import { useState, useEffect } from "react";
import type { MotionCapabilities, MotionMode } from "./capabilities";
import { resolveMotionMode, isCoarsePointer } from "./capabilities";

export function useMotionCapabilities(): MotionCapabilities {
  const [capabilities, setCapabilities] = useState<MotionCapabilities>({
    mode: "static",
    reducedMotion: false,
    coarsePointer: false,
    documentVisible: true,
    initialized: false,
  });

  useEffect(() => {
    const mode = resolveMotionMode();
    const coarsePointer = isCoarsePointer();

    setCapabilities({
      mode,
      reducedMotion: mode === "reduced",
      coarsePointer,
      documentVisible: !document.hidden,
      initialized: true,
    });

    // Listen for reduced-motion changes
    const motionQuery = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    );
    const handleMotionChange = (e: MediaQueryListEvent) => {
      const newMode: MotionMode = e.matches ? "reduced" : "full";
      setCapabilities((prev) => ({
        ...prev,
        mode: newMode,
        reducedMotion: e.matches,
      }));
    };
    motionQuery.addEventListener("change", handleMotionChange);

    // Listen for visibility changes
    const handleVisibility = () => {
      setCapabilities((prev) => ({
        ...prev,
        documentVisible: !document.hidden,
      }));
    };
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      motionQuery.removeEventListener("change", handleMotionChange);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, []);

  return capabilities;
}
