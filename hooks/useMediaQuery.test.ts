import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useMediaQuery } from './useMediaQuery';

describe('useMediaQuery', () => {
  let listeners: Map<string, ((e: MediaQueryListEvent) => void)[]>;
  let mockMatches: Map<string, boolean>;

  beforeEach(() => {
    listeners = new Map();
    mockMatches = new Map();

    vi.stubGlobal('matchMedia', (query: string) => {
      if (!listeners.has(query)) {
        listeners.set(query, []);
      }
      return {
        matches: mockMatches.get(query) ?? false,
        media: query,
        addEventListener: (_event: string, handler: (e: MediaQueryListEvent) => void) => {
          listeners.get(query)!.push(handler);
        },
        removeEventListener: (_event: string, handler: (e: MediaQueryListEvent) => void) => {
          const handlers = listeners.get(query)!;
          const idx = handlers.indexOf(handler);
          if (idx !== -1) handlers.splice(idx, 1);
        },
      };
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('returns false initially (SSR-safe default)', () => {
    const { result } = renderHook(() => useMediaQuery('(min-width: 768px)'));
    // Before effect runs, state is false
    expect(result.current).toBe(false);
  });

  it('returns true when the media query matches', () => {
    mockMatches.set('(min-width: 768px)', true);
    const { result } = renderHook(() => useMediaQuery('(min-width: 768px)'));
    expect(result.current).toBe(true);
  });

  it('returns false when the media query does not match', () => {
    mockMatches.set('(min-width: 768px)', false);
    const { result } = renderHook(() => useMediaQuery('(min-width: 768px)'));
    expect(result.current).toBe(false);
  });

  it('updates when the media query match changes', () => {
    mockMatches.set('(min-width: 768px)', false);
    const { result } = renderHook(() => useMediaQuery('(min-width: 768px)'));
    expect(result.current).toBe(false);

    // Simulate a change event
    act(() => {
      const handlers = listeners.get('(min-width: 768px)') ?? [];
      handlers.forEach((handler) =>
        handler({ matches: true } as MediaQueryListEvent)
      );
    });

    expect(result.current).toBe(true);
  });

  it('cleans up event listener on unmount', () => {
    mockMatches.set('(min-width: 1024px)', true);
    const { unmount } = renderHook(() => useMediaQuery('(min-width: 1024px)'));

    expect(listeners.get('(min-width: 1024px)')!.length).toBe(1);
    unmount();
    expect(listeners.get('(min-width: 1024px)')!.length).toBe(0);
  });

  it('re-subscribes when the query string changes', () => {
    mockMatches.set('(min-width: 768px)', true);
    mockMatches.set('(min-width: 1024px)', false);

    const { result, rerender } = renderHook(
      ({ query }) => useMediaQuery(query),
      { initialProps: { query: '(min-width: 768px)' } }
    );

    expect(result.current).toBe(true);

    rerender({ query: '(min-width: 1024px)' });
    expect(result.current).toBe(false);
  });
});
