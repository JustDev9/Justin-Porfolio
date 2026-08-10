"use client";

import type { ReactNode } from "react";

interface SmoothScrollProviderProps {
  children: ReactNode;
}

/**
 * Pass-through wrapper. Lenis smooth scroll removed per redesign.
 * Retained so existing imports don't break during incremental migration.
 */
export function SmoothScrollProvider({ children }: SmoothScrollProviderProps) {
  return <>{children}</>;
}
