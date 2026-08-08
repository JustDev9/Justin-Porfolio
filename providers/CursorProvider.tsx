'use client';

import { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';

export type HoverType = 'default' | 'link' | 'project' | 'button' | 'text';

export interface CursorState {
  x: number;
  y: number;
  isHovering: boolean;
  hoverType: HoverType;
}

interface CursorContextValue {
  cursor: CursorState;
  setCursorHover: (isHovering: boolean, hoverType?: HoverType) => void;
  isEnabled: boolean;
}

const CursorContext = createContext<CursorContextValue | null>(null);

interface CursorProviderProps {
  children: React.ReactNode;
}

/**
 * Provides global cursor state (position + hover info) via React context.
 * Only activates on non-touch devices (pointer: fine).
 */
export function CursorProvider({ children }: CursorProviderProps) {
  const [cursor, setCursor] = useState<CursorState>({
    x: 0,
    y: 0,
    isHovering: false,
    hoverType: 'default',
  });
  const [isEnabled, setIsEnabled] = useState(false);
  const rafRef = useRef<number | null>(null);

  // Detect non-touch devices via matchMedia
  useEffect(() => {
    const mediaQuery = window.matchMedia('(pointer: fine)');
    setIsEnabled(mediaQuery.matches);

    const handleChange = (e: MediaQueryListEvent) => {
      setIsEnabled(e.matches);
    };

    mediaQuery.addEventListener('change', handleChange);
    return () => {
      mediaQuery.removeEventListener('change', handleChange);
    };
  }, []);

  // Track mouse position only when enabled
  useEffect(() => {
    if (!isEnabled) return;

    const handleMouseMove = (e: MouseEvent) => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
      }

      rafRef.current = requestAnimationFrame(() => {
        setCursor((prev) => ({
          ...prev,
          x: e.clientX,
          y: e.clientY,
        }));
        rafRef.current = null;
      });
    };

    window.addEventListener('mousemove', handleMouseMove, { passive: true });

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, [isEnabled]);

  const setCursorHover = useCallback((isHovering: boolean, hoverType: HoverType = 'default') => {
    setCursor((prev) => ({
      ...prev,
      isHovering,
      hoverType: isHovering ? hoverType : 'default',
    }));
  }, []);

  return (
    <CursorContext.Provider value={{ cursor, setCursorHover, isEnabled }}>
      {children}
    </CursorContext.Provider>
  );
}

/**
 * Hook to consume cursor state from CursorProvider.
 * Must be used within a CursorProvider.
 */
export function useCursor(): CursorContextValue {
  const context = useContext(CursorContext);
  if (!context) {
    throw new Error('useCursor must be used within a CursorProvider');
  }
  return context;
}
