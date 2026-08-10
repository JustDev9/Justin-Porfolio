"use client";

interface ThemeProviderProps {
  children: React.ReactNode;
}

/**
 * Pass-through wrapper. Theme toggle removed per redesign.
 * Retained so existing imports don't break during incremental migration.
 */
export function ThemeProvider({ children }: ThemeProviderProps) {
  return <>{children}</>;
}
