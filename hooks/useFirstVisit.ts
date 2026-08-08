'use client';

import { useState, useCallback, useEffect } from 'react';

const STORAGE_KEY = 'has-visited';

interface UseFirstVisitReturn {
  isFirstVisit: boolean;
  markVisited: () => void;
}

/**
 * Hook that checks sessionStorage for a "has-visited" key to determine
 * if this is the visitor's first visit in the current session.
 * Used to control loading screen display.
 *
 * Handles SSR by returning isFirstVisit = false on the server to avoid
 * loading screen flash during hydration.
 *
 * @returns { isFirstVisit, markVisited }
 */
export function useFirstVisit(): UseFirstVisitReturn {
  const [isFirstVisit, setIsFirstVisit] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    try {
      const hasVisited = sessionStorage.getItem(STORAGE_KEY);
      if (!hasVisited) {
        setIsFirstVisit(true);
      }
    } catch {
      // sessionStorage may be unavailable (e.g., private browsing in some browsers)
      setIsFirstVisit(false);
    }
  }, []);

  const markVisited = useCallback(() => {
    try {
      sessionStorage.setItem(STORAGE_KEY, 'true');
    } catch {
      // Silently fail if sessionStorage is unavailable
    }
    setIsFirstVisit(false);
  }, []);

  return { isFirstVisit, markVisited };
}
