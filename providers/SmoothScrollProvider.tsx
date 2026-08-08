"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { LenisContext } from "@/hooks/useLenis";
import type Lenis from "@studio-freight/lenis";

interface SmoothScrollProviderProps {
  children: ReactNode;
}

/**
 * Initializes Lenis smooth scrolling and provides the instance via context.
 * Falls back to native smooth scroll if Lenis fails to initialize.
 */
export function SmoothScrollProvider({ children }: SmoothScrollProviderProps) {
  const [lenis, setLenis] = useState<Lenis | null>(null);
  const rafIdRef = useRef<number | null>(null);

  useEffect(() => {
    let instance: Lenis | null = null;
    let destroyed = false;

    async function initLenis() {
      try {
        const LenisModule = await import("@studio-freight/lenis");
        const LenisClass = LenisModule.default;

        if (destroyed) return;

        instance = new LenisClass({
          smoothWheel: true,
          lerp: 0.1,
          duration: 1.2,
        });

        setLenis(instance);

        // Set up RAF loop
        const raf = (time: number) => {
          if (instance && !destroyed) {
            instance.raf(time);
            rafIdRef.current = requestAnimationFrame(raf);
          }
        };

        rafIdRef.current = requestAnimationFrame(raf);
      } catch {
        // Lenis failed to initialize — fall back to native smooth scroll
        if (!destroyed) {
          document.documentElement.style.scrollBehavior = "smooth";
          setLenis(null);
        }
      }
    }

    initLenis();

    return () => {
      destroyed = true;
      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
      if (instance) {
        instance.destroy();
      }
    };
  }, []);

  return (
    <LenisContext.Provider value={{ lenis }}>
      {children}
    </LenisContext.Provider>
  );
}
