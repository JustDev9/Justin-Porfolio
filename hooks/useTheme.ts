'use client';

import { useState, useEffect, useCallback } from 'react';
import { useTheme as useNextTheme } from 'next-themes';

interface UseThemeReturn {
  theme: string | undefined;
  setTheme: (theme: string) => void;
  resolvedTheme: string | undefined;
  toggleTheme: () => void;
  mounted: boolean;
}

/**
 * Wraps next-themes useTheme() for a simpler interface.
 * Provides a toggleTheme function to flip between 'dark' and 'light'.
 * Handles mounted state to avoid hydration mismatch — consumers should
 * check `mounted` before rendering theme-dependent UI.
 *
 * @returns { theme, setTheme, resolvedTheme, toggleTheme, mounted }
 */
export function useTheme(): UseThemeReturn {
  const { theme, setTheme, resolvedTheme } = useNextTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme(resolvedTheme === 'dark' ? 'light' : 'dark');
  }, [resolvedTheme, setTheme]);

  return {
    theme,
    setTheme,
    resolvedTheme,
    toggleTheme,
    mounted,
  };
}
