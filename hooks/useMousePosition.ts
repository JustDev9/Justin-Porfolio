'use client';

import { useState, useEffect, useCallback } from 'react';

interface NormalizedMousePosition {
  x: number; // 0-1 relative to viewport width
  y: number; // 0-1 relative to viewport height
}

/**
 * Hook that returns normalized mouse position where values are 0-1
 * relative to the viewport dimensions.
 * Uses requestAnimationFrame for smooth tracking.
 */
export function useMousePosition(): NormalizedMousePosition {
  const [position, setPosition] = useState<NormalizedMousePosition>({ x: 0.5, y: 0.5 });

  const handleMouseMove = useCallback((e: MouseEvent) => {
    const x = e.clientX / window.innerWidth;
    const y = e.clientY / window.innerHeight;

    requestAnimationFrame(() => {
      setPosition({ x, y });
    });
  }, []);

  useEffect(() => {
    window.addEventListener('mousemove', handleMouseMove, { passive: true });

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
    };
  }, [handleMouseMove]);

  return position;
}
