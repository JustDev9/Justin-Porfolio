"use client";

import { useRef, useEffect } from "react";
import { createResourceRegistry, type ResourceRegistry } from "./resource-registry";

/**
 * Creates a route-scoped ResourceRegistry that:
 * - Pauses on document hidden (within 1 second via visibility listener)
 * - Resumes on document visible (idempotent)
 * - Disposes all on unmount (within 1 second)
 */
export function useResourceRegistry(): ResourceRegistry {
  const registryRef = useRef<ResourceRegistry | null>(null);

  if (!registryRef.current) {
    registryRef.current = createResourceRegistry();
  }

  useEffect(() => {
    const registry = registryRef.current!;

    const handleVisibility = () => {
      if (document.hidden) {
        registry.pauseContinuous("hidden");
      } else {
        registry.resumeContinuous();
      }
    };

    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
      registry.disposeAll();
    };
  }, []);

  return registryRef.current;
}
