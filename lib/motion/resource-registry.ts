// lib/motion/resource-registry.ts

export type ResourceKind = "raf" | "timeline" | "observer" | "timer" | "listener" | "media" | "lenis";

export interface DisposableResource {
  kind: ResourceKind;
  pause?(): void;
  resume?(): void;
  dispose(): void;
}

export interface ResourceSnapshot {
  raf: number;
  timeline: number;
  observer: number;
  timer: number;
  listener: number;
  media: number;
  lenis: number;
}

export interface ResourceRegistry {
  /** Register a resource and return a deregistration function. */
  register(resource: DisposableResource): () => void;
  /** Pause all continuous resources (hidden/offscreen). */
  pauseContinuous(reason: "hidden" | "offscreen"): void;
  /** Resume previously paused resources (idempotent). */
  resumeContinuous(): void;
  /** Dispose all registered resources and clear the registry. */
  disposeAll(): void;
  /** Get current counts by resource kind. */
  snapshot(): ResourceSnapshot;
  /** Whether the registry is currently paused. */
  isPaused(): boolean;
  /** Whether the registry has been disposed. */
  isDisposed(): boolean;
}

export function createResourceRegistry(): ResourceRegistry {
  const resources = new Set<DisposableResource>();
  let paused = false;
  let disposed = false;

  function register(resource: DisposableResource): () => void {
    if (disposed) {
      // Already disposed — immediately dispose the new resource
      resource.dispose();
      return () => {};
    }
    resources.add(resource);
    // If currently paused, pause the new resource too
    if (paused && resource.pause) {
      resource.pause();
    }
    return () => {
      if (resources.has(resource)) {
        resource.dispose();
        resources.delete(resource);
      }
    };
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  function pauseContinuous(_reason: "hidden" | "offscreen"): void {
    if (paused || disposed) return;
    paused = true;
    resources.forEach((resource) => {
      resource.pause?.();
    });
  }

  function resumeContinuous(): void {
    if (!paused || disposed) return;
    paused = false;
    resources.forEach((resource) => {
      resource.resume?.();
    });
  }

  function disposeAll(): void {
    if (disposed) return;
    disposed = true;
    resources.forEach((resource) => {
      resource.dispose();
    });
    resources.clear();
  }

  function snapshot(): ResourceSnapshot {
    const counts: ResourceSnapshot = {
      raf: 0,
      timeline: 0,
      observer: 0,
      timer: 0,
      listener: 0,
      media: 0,
      lenis: 0,
    };
    resources.forEach((resource) => {
      counts[resource.kind] = counts[resource.kind] + 1;
    });
    return counts;
  }

  return {
    register,
    pauseContinuous,
    resumeContinuous,
    disposeAll,
    snapshot,
    isPaused: () => paused,
    isDisposed: () => disposed,
  };
}
