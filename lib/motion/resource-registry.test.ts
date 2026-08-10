import { describe, it, expect, vi } from "vitest";
import { createResourceRegistry, type DisposableResource } from "./resource-registry";

function mockResource(kind: DisposableResource["kind"] = "raf"): DisposableResource & {
  pause: ReturnType<typeof vi.fn>;
  resume: ReturnType<typeof vi.fn>;
  dispose: ReturnType<typeof vi.fn>;
} {
  return {
    kind,
    pause: vi.fn(),
    resume: vi.fn(),
    dispose: vi.fn(),
  };
}

describe("createResourceRegistry", () => {
  it("register adds resources and returns a deregistration function", () => {
    const registry = createResourceRegistry();
    const resource = mockResource("raf");

    const deregister = registry.register(resource);

    expect(registry.snapshot().raf).toBe(1);

    deregister();

    expect(registry.snapshot().raf).toBe(0);
    expect(resource.dispose).toHaveBeenCalledOnce();
  });

  it("deregistration is idempotent — calling twice does not double-dispose", () => {
    const registry = createResourceRegistry();
    const resource = mockResource("timer");

    const deregister = registry.register(resource);
    deregister();
    deregister();

    expect(resource.dispose).toHaveBeenCalledOnce();
  });

  it("pauseContinuous calls pause() on all registered resources", () => {
    const registry = createResourceRegistry();
    const r1 = mockResource("raf");
    const r2 = mockResource("timeline");
    const r3 = mockResource("observer");

    registry.register(r1);
    registry.register(r2);
    registry.register(r3);

    registry.pauseContinuous("hidden");

    expect(r1.pause).toHaveBeenCalledOnce();
    expect(r2.pause).toHaveBeenCalledOnce();
    expect(r3.pause).toHaveBeenCalledOnce();
  });

  it("pauseContinuous is idempotent — calling twice does not double-pause", () => {
    const registry = createResourceRegistry();
    const resource = mockResource("raf");

    registry.register(resource);
    registry.pauseContinuous("hidden");
    registry.pauseContinuous("offscreen");

    expect(resource.pause).toHaveBeenCalledOnce();
  });

  it("resumeContinuous calls resume() on paused resources (idempotent)", () => {
    const registry = createResourceRegistry();
    const resource = mockResource("raf");

    registry.register(resource);
    registry.pauseContinuous("hidden");
    registry.resumeContinuous();

    expect(resource.resume).toHaveBeenCalledOnce();

    // Second resume call should be no-op since not paused
    registry.resumeContinuous();
    expect(resource.resume).toHaveBeenCalledOnce();
  });

  it("resumeContinuous is no-op if not paused", () => {
    const registry = createResourceRegistry();
    const resource = mockResource("raf");

    registry.register(resource);
    registry.resumeContinuous();

    expect(resource.resume).not.toHaveBeenCalled();
  });

  it("disposeAll calls dispose() on all resources and clears registry", () => {
    const registry = createResourceRegistry();
    const r1 = mockResource("raf");
    const r2 = mockResource("timeline");
    const r3 = mockResource("listener");

    registry.register(r1);
    registry.register(r2);
    registry.register(r3);

    registry.disposeAll();

    expect(r1.dispose).toHaveBeenCalledOnce();
    expect(r2.dispose).toHaveBeenCalledOnce();
    expect(r3.dispose).toHaveBeenCalledOnce();

    // Registry is cleared
    const snap = registry.snapshot();
    expect(snap.raf).toBe(0);
    expect(snap.timeline).toBe(0);
    expect(snap.listener).toBe(0);
  });

  it("disposeAll is idempotent — calling twice does not double-dispose", () => {
    const registry = createResourceRegistry();
    const resource = mockResource("media");

    registry.register(resource);
    registry.disposeAll();
    registry.disposeAll();

    expect(resource.dispose).toHaveBeenCalledOnce();
  });

  it("snapshot returns correct counts by kind", () => {
    const registry = createResourceRegistry();

    registry.register(mockResource("raf"));
    registry.register(mockResource("raf"));
    registry.register(mockResource("timeline"));
    registry.register(mockResource("observer"));
    registry.register(mockResource("timer"));
    registry.register(mockResource("timer"));
    registry.register(mockResource("timer"));
    registry.register(mockResource("listener"));
    registry.register(mockResource("media"));
    registry.register(mockResource("lenis"));

    const snap = registry.snapshot();
    expect(snap).toEqual({
      raf: 2,
      timeline: 1,
      observer: 1,
      timer: 3,
      listener: 1,
      media: 1,
      lenis: 1,
    });
  });

  it("after disposeAll, new registrations are immediately disposed", () => {
    const registry = createResourceRegistry();
    registry.disposeAll();

    const resource = mockResource("raf");
    const deregister = registry.register(resource);

    expect(resource.dispose).toHaveBeenCalledOnce();
    expect(registry.snapshot().raf).toBe(0);

    // Deregister should be a no-op
    deregister();
    expect(resource.dispose).toHaveBeenCalledOnce();
  });

  it("registering while paused immediately pauses the new resource", () => {
    const registry = createResourceRegistry();
    registry.pauseContinuous("hidden");

    const resource = mockResource("timeline");
    registry.register(resource);

    expect(resource.pause).toHaveBeenCalledOnce();
  });

  it("isPaused reflects correct state", () => {
    const registry = createResourceRegistry();

    expect(registry.isPaused()).toBe(false);

    registry.pauseContinuous("hidden");
    expect(registry.isPaused()).toBe(true);

    registry.resumeContinuous();
    expect(registry.isPaused()).toBe(false);
  });

  it("isDisposed reflects correct state", () => {
    const registry = createResourceRegistry();

    expect(registry.isDisposed()).toBe(false);

    registry.disposeAll();
    expect(registry.isDisposed()).toBe(true);
  });

  it("pauseContinuous after disposeAll is no-op", () => {
    const registry = createResourceRegistry();
    const resource = mockResource("raf");
    registry.register(resource);
    registry.disposeAll();

    resource.pause.mockClear();
    registry.pauseContinuous("offscreen");

    expect(resource.pause).not.toHaveBeenCalled();
    expect(registry.isPaused()).toBe(false);
  });

  it("resumeContinuous after disposeAll is no-op", () => {
    const registry = createResourceRegistry();
    const resource = mockResource("raf");
    registry.register(resource);
    registry.pauseContinuous("hidden");
    registry.disposeAll();

    resource.resume.mockClear();
    registry.resumeContinuous();

    expect(resource.resume).not.toHaveBeenCalled();
  });

  it("handles resources without pause/resume gracefully", () => {
    const registry = createResourceRegistry();
    const resource: DisposableResource = {
      kind: "timer",
      dispose: vi.fn(),
    };

    registry.register(resource);

    // Should not throw
    registry.pauseContinuous("hidden");
    registry.resumeContinuous();
    registry.disposeAll();

    expect(resource.dispose).toHaveBeenCalledOnce();
  });
});
