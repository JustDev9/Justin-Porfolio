"use client";

import { createContext, useContext } from "react";
import type Lenis from "@studio-freight/lenis";

export interface LenisContextValue {
  lenis: Lenis | null;
}

export const LenisContext = createContext<LenisContextValue>({ lenis: null });

/**
 * Hook to access the Lenis smooth scroll instance.
 * Returns null if Lenis failed to initialize or is unavailable.
 */
export function useLenis(): Lenis | null {
  const { lenis } = useContext(LenisContext);
  return lenis;
}
