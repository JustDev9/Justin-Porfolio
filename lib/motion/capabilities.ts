"use client";

export type MotionMode = "static" | "reduced" | "full";

export interface MotionCapabilities {
  mode: MotionMode;
  reducedMotion: boolean;
  coarsePointer: boolean;
  documentVisible: boolean;
  initialized: boolean;
}

/**
 * Resolves motion mode from browser capabilities.
 *
 * - "static": Server default / JS not loaded / initialization failed
 * - "reduced": prefers-reduced-motion is active
 * - "full": Fine pointer, no reduced-motion, JS initialized successfully
 *
 * NEVER hides server content. All modes preserve:
 * - Complete native actions
 * - Final visible states
 * - Reading order
 * - Navigation without overlays
 */
export function resolveMotionMode(): MotionMode {
  if (typeof window === "undefined") return "static";

  try {
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (reducedMotion) return "reduced";
    return "full";
  } catch {
    return "static"; // Initialization failure → static mode
  }
}

export function isCoarsePointer(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.matchMedia("(pointer: coarse)").matches;
  } catch {
    return false;
  }
}
