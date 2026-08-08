import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useFirstVisit } from './useFirstVisit';

describe('useFirstVisit', () => {
  let storage: Record<string, string>;

  beforeEach(() => {
    storage = {};
    vi.stubGlobal('sessionStorage', {
      getItem: (key: string) => storage[key] ?? null,
      setItem: (key: string, value: string) => {
        storage[key] = value;
      },
      removeItem: (key: string) => {
        delete storage[key];
      },
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('returns isFirstVisit = true when sessionStorage has no "has-visited" key', () => {
    const { result } = renderHook(() => useFirstVisit());
    expect(result.current.isFirstVisit).toBe(true);
  });

  it('returns isFirstVisit = false when sessionStorage already has "has-visited"', () => {
    storage['has-visited'] = 'true';
    const { result } = renderHook(() => useFirstVisit());
    expect(result.current.isFirstVisit).toBe(false);
  });

  it('markVisited sets sessionStorage and updates state to false', () => {
    const { result } = renderHook(() => useFirstVisit());
    expect(result.current.isFirstVisit).toBe(true);

    act(() => {
      result.current.markVisited();
    });

    expect(result.current.isFirstVisit).toBe(false);
    expect(storage['has-visited']).toBe('true');
  });

  it('handles sessionStorage being unavailable gracefully', () => {
    vi.stubGlobal('sessionStorage', {
      getItem: () => {
        throw new Error('SecurityError');
      },
      setItem: () => {
        throw new Error('SecurityError');
      },
      removeItem: () => {
        throw new Error('SecurityError');
      },
    });

    const { result } = renderHook(() => useFirstVisit());
    // Falls back to false when storage is unavailable
    expect(result.current.isFirstVisit).toBe(false);

    // markVisited should not throw
    act(() => {
      result.current.markVisited();
    });
    expect(result.current.isFirstVisit).toBe(false);
  });
});
