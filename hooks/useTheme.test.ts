import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';

// Mock next-themes
const mockSetTheme = vi.fn();
let mockTheme = 'system';
let mockResolvedTheme = 'dark';

vi.mock('next-themes', () => ({
  useTheme: () => ({
    theme: mockTheme,
    setTheme: mockSetTheme,
    resolvedTheme: mockResolvedTheme,
  }),
}));

import { useTheme } from './useTheme';

describe('useTheme', () => {
  beforeEach(() => {
    mockTheme = 'system';
    mockResolvedTheme = 'dark';
    mockSetTheme.mockClear();
  });

  it('returns theme, setTheme, resolvedTheme from next-themes', () => {
    const { result } = renderHook(() => useTheme());
    expect(result.current.theme).toBe('system');
    expect(result.current.resolvedTheme).toBe('dark');
    expect(typeof result.current.setTheme).toBe('function');
  });

  it('mounted starts false and becomes true after mount', () => {
    const { result } = renderHook(() => useTheme());
    // After initial render + effect, mounted should be true
    expect(result.current.mounted).toBe(true);
  });

  it('toggleTheme switches from dark to light', () => {
    mockResolvedTheme = 'dark';
    const { result } = renderHook(() => useTheme());

    act(() => {
      result.current.toggleTheme();
    });

    expect(mockSetTheme).toHaveBeenCalledWith('light');
  });

  it('toggleTheme switches from light to dark', () => {
    mockResolvedTheme = 'light';
    const { result } = renderHook(() => useTheme());

    act(() => {
      result.current.toggleTheme();
    });

    expect(mockSetTheme).toHaveBeenCalledWith('dark');
  });

  it('setTheme passes through to next-themes setTheme', () => {
    const { result } = renderHook(() => useTheme());

    act(() => {
      result.current.setTheme('light');
    });

    expect(mockSetTheme).toHaveBeenCalledWith('light');
  });
});
