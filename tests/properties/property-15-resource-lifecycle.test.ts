// Feature: portfolio-website, Property 15: Resource lifecycle is idempotent and leak-free

import { describe, it, expect } from "vitest";
import * as fc from "fast-check";
import { createResourceRegistry, type ResourceKind, type DisposableResource } from "@/lib/motion/resource-registry";

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const RESOURCE_KINDS: ResourceKind[] = ["raf", "timeline", "observer", "timer", "listener", "media", "lenis"];

// ---------------------------------------------------------------------------
// Operation model
// ---------------------------------------------------------------------------

type Op =
  | { type: "register"; kind: ResourceKind }
  | { type: "pause"; reason: "hidden" | "offscreen" }
  | { type: "resume" }
  | { type: "dispose" };

// ---------------------------------------------------------------------------
// Arbitrary generators
// ---------------------------------------------------------------------------

const resourceKindArb: fc.Arbitrary<ResourceKind> = fc.constantFrom(...RESOURCE_KINDS);

const opArb: fc.Arbitrary<Op> = fc.oneof(
  resourceKindArb.map((kind) => ({ type: "register" as const, kind })),
  fc.constantFrom("hidden" as const, "offscreen" as const).map((reason) => ({
    type: "pause" as const,
    reason,
  })),
  fc.constant({ type: "resume" as const }),
  fc.constant({ type: "dispose" as const }),
);

const opSequenceArb: fc.Arbitrary<Op[]> = fc.array(opArb, { minLength: 4, maxLength: 20 });

// ---------------------------------------------------------------------------
// Test helper: create a trackable disposable resource
// ---------------------------------------------------------------------------

function createTrackableResource(kind: ResourceKind) {
  const tracker = {
    kind,
    disposeCount: 0,
    pauseCount: 0,
    resumeCount: 0,
  };

  const resource: DisposableResource = {
    kind,
    pause() {
      tracker.pauseCount++;
    },
    resume() {
      tracker.resumeCount++;
    },
    dispose() {
      tracker.disposeCount++;
    },
  };

  return { resource, tracker };
}

// ---------------------------------------------------------------------------
// Property tests
// ---------------------------------------------------------------------------

describe("Property 15: Resource lifecycle is idempotent and leak-free", () => {
  it("after disposeAll(), snapshot() returns zero counts for all resource kinds", () => {
    fc.assert(
      fc.property(opSequenceArb, (ops) => {
        const registry = createResourceRegistry();

        // Execute operations
        for (const op of ops) {
          switch (op.type) {
            case "register": {
              const { resource } = createTrackableResource(op.kind);
              registry.register(resource);
              break;
            }
            case "pause":
              registry.pauseContinuous(op.reason);
              break;
            case "resume":
              registry.resumeContinuous();
              break;
            case "dispose":
              registry.disposeAll();
              break;
          }
        }

        // Final disposal
        registry.disposeAll();

        const snap = registry.snapshot();
        for (const kind of RESOURCE_KINDS) {
          expect(snap[kind]).toBe(0);
        }
      }),
      { numRuns: 100 },
    );
  });

  it("isDisposed() returns true after disposal", () => {
    fc.assert(
      fc.property(opSequenceArb, (ops) => {
        const registry = createResourceRegistry();

        for (const op of ops) {
          switch (op.type) {
            case "register": {
              const { resource } = createTrackableResource(op.kind);
              registry.register(resource);
              break;
            }
            case "pause":
              registry.pauseContinuous(op.reason);
              break;
            case "resume":
              registry.resumeContinuous();
              break;
            case "dispose":
              registry.disposeAll();
              break;
          }
        }

        registry.disposeAll();
        expect(registry.isDisposed()).toBe(true);
      }),
      { numRuns: 100 },
    );
  });

  it("calling disposeAll() again (idempotent) does not throw", () => {
    fc.assert(
      fc.property(opSequenceArb, (ops) => {
        const registry = createResourceRegistry();

        for (const op of ops) {
          switch (op.type) {
            case "register": {
              const { resource } = createTrackableResource(op.kind);
              registry.register(resource);
              break;
            }
            case "pause":
              registry.pauseContinuous(op.reason);
              break;
            case "resume":
              registry.resumeContinuous();
              break;
            case "dispose":
              registry.disposeAll();
              break;
          }
        }

        registry.disposeAll();
        expect(() => registry.disposeAll()).not.toThrow();
        expect(() => registry.disposeAll()).not.toThrow();
      }),
      { numRuns: 100 },
    );
  });

  it("pauseContinuous() and resumeContinuous() after disposal do not throw", () => {
    fc.assert(
      fc.property(opSequenceArb, (ops) => {
        const registry = createResourceRegistry();

        for (const op of ops) {
          switch (op.type) {
            case "register": {
              const { resource } = createTrackableResource(op.kind);
              registry.register(resource);
              break;
            }
            case "pause":
              registry.pauseContinuous(op.reason);
              break;
            case "resume":
              registry.resumeContinuous();
              break;
            case "dispose":
              registry.disposeAll();
              break;
          }
        }

        registry.disposeAll();
        expect(() => registry.pauseContinuous("hidden")).not.toThrow();
        expect(() => registry.pauseContinuous("offscreen")).not.toThrow();
        expect(() => registry.resumeContinuous()).not.toThrow();
      }),
      { numRuns: 100 },
    );
  });

  it("resources registered after disposal are immediately disposed", () => {
    fc.assert(
      fc.property(resourceKindArb, (kind) => {
        const registry = createResourceRegistry();
        registry.disposeAll();

        const { resource, tracker } = createTrackableResource(kind);
        registry.register(resource);

        // Resource should have been immediately disposed
        expect(tracker.disposeCount).toBe(1);

        // Snapshot should still be zero
        const snap = registry.snapshot();
        expect(snap[kind]).toBe(0);
      }),
      { numRuns: 100 },
    );
  });

  it("pause followed by pause is idempotent (does not duplicate pauses)", () => {
    fc.assert(
      fc.property(resourceKindArb, (kind) => {
        const registry = createResourceRegistry();
        const { resource, tracker } = createTrackableResource(kind);
        registry.register(resource);

        // Pause twice
        registry.pauseContinuous("hidden");
        registry.pauseContinuous("hidden");
        registry.pauseContinuous("offscreen");

        // Resource should only have been paused once (registry guards idempotence)
        expect(tracker.pauseCount).toBe(1);
      }),
      { numRuns: 100 },
    );
  });

  it("resume followed by resume without prior pause does not duplicate resumes", () => {
    fc.assert(
      fc.property(resourceKindArb, (kind) => {
        const registry = createResourceRegistry();
        const { resource, tracker } = createTrackableResource(kind);
        registry.register(resource);

        // Resume without pause — should be no-op since not paused
        registry.resumeContinuous();
        registry.resumeContinuous();

        expect(tracker.resumeCount).toBe(0);

        // Now pause and resume — only one resume should go through
        registry.pauseContinuous("hidden");
        registry.resumeContinuous();
        registry.resumeContinuous();

        expect(tracker.resumeCount).toBe(1);
      }),
      { numRuns: 100 },
    );
  });

  it("each resource dispose() is called exactly once after disposeAll()", () => {
    fc.assert(
      fc.property(
        fc.array(resourceKindArb, { minLength: 1, maxLength: 15 }),
        (kinds) => {
          const registry = createResourceRegistry();
          const trackers: { disposeCount: number; kind: ResourceKind }[] = [];

          for (const kind of kinds) {
            const { resource, tracker } = createTrackableResource(kind);
            registry.register(resource);
            trackers.push(tracker);
          }

          registry.disposeAll();

          for (const tracker of trackers) {
            expect(tracker.disposeCount).toBe(1);
          }

          // Calling disposeAll() again should NOT call dispose on already-disposed resources
          registry.disposeAll();

          for (const tracker of trackers) {
            expect(tracker.disposeCount).toBe(1);
          }
        },
      ),
      { numRuns: 100 },
    );
  });

  it("arbitrary operation sequences never leave dangling resources after final disposal", () => {
    fc.assert(
      fc.property(opSequenceArb, (ops) => {
        const registry = createResourceRegistry();
        const allTrackers: { disposeCount: number; kind: ResourceKind }[] = [];
        let disposedBeforeRegister = false;

        for (const op of ops) {
          switch (op.type) {
            case "register": {
              const { resource, tracker } = createTrackableResource(op.kind);
              if (registry.isDisposed()) {
                disposedBeforeRegister = true;
              }
              registry.register(resource);
              allTrackers.push(tracker);
              break;
            }
            case "pause":
              registry.pauseContinuous(op.reason);
              break;
            case "resume":
              registry.resumeContinuous();
              break;
            case "dispose":
              registry.disposeAll();
              break;
          }
        }

        // Final disposal
        registry.disposeAll();

        // Every tracked resource should have been disposed exactly once
        for (const tracker of allTrackers) {
          expect(tracker.disposeCount).toBe(1);
        }

        // Snapshot should be completely clean
        const snap = registry.snapshot();
        for (const kind of RESOURCE_KINDS) {
          expect(snap[kind]).toBe(0);
        }

        // Suppress unused var warning
        void disposedBeforeRegister;
      }),
      { numRuns: 100 },
    );
  });
});
