"use client";

import { createContext, useContext } from "react";

export type HoverType = "default" | "link" | "project" | "button" | "text";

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
 * Pass-through wrapper. Custom cursor removed per redesign.
 * Retained so existing imports don't break during incremental migration.
 * Context still exported with no-op values for consumers.
 */
export function CursorProvider({ children }: CursorProviderProps) {
  return (
    <CursorContext.Provider
      value={{
        cursor: { x: 0, y: 0, isHovering: false, hoverType: "default" },
        setCursorHover: () => {},
        isEnabled: false,
      }}
    >
      {children}
    </CursorContext.Provider>
  );
}

/**
 * Hook to consume cursor state from CursorProvider.
 * Returns no-op values since custom cursor is disabled.
 */
export function useCursor(): CursorContextValue {
  const context = useContext(CursorContext);
  if (!context) {
    throw new Error("useCursor must be used within a CursorProvider");
  }
  return context;
}
