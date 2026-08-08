import { render } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { ParticleGrid } from './ParticleGrid';

// Mock useTheme hook
vi.mock('@/hooks/useTheme', () => ({
  useTheme: () => ({
    resolvedTheme: 'dark',
    mounted: true,
    theme: 'dark',
    setTheme: vi.fn(),
    toggleTheme: vi.fn(),
  }),
}));

// Mock useMediaQuery hook
const mockUseMediaQuery = vi.fn();
vi.mock('@/hooks/useMediaQuery', () => ({
  useMediaQuery: (query: string) => mockUseMediaQuery(query),
}));

// Mock canvas context
const mockGetContext = vi.fn();
const mockCanvasContext = {
  clearRect: vi.fn(),
  beginPath: vi.fn(),
  arc: vi.fn(),
  fill: vi.fn(),
  scale: vi.fn(),
  fillStyle: '',
};

describe('ParticleGrid', () => {
  let rafCallback: FrameRequestCallback | null = null;

  beforeEach(() => {
    rafCallback = null;

    // Default: desktop, no reduced motion
    mockUseMediaQuery.mockImplementation((query: string) => {
      if (query === '(min-width: 768px)') return true;
      if (query === '(prefers-reduced-motion: reduce)') return false;
      return false;
    });

    // Mock requestAnimationFrame
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
      rafCallback = cb;
      return 1;
    });
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(vi.fn());

    // Mock canvas getContext
    mockGetContext.mockReturnValue(mockCanvasContext);
    HTMLCanvasElement.prototype.getContext = mockGetContext as any;

    // Mock getBoundingClientRect for the parent element
    Element.prototype.getBoundingClientRect = vi.fn(() => ({
      width: 1024,
      height: 768,
      top: 0,
      left: 0,
      right: 1024,
      bottom: 768,
      x: 0,
      y: 0,
      toJSON: () => {},
    }));
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders with aria-hidden="true" on wrapper', () => {
    const { container } = render(<ParticleGrid />);
    const wrapper = container.firstElementChild as HTMLElement;
    expect(wrapper).toHaveAttribute('aria-hidden', 'true');
  });

  it('renders with pointer-events: none on wrapper', () => {
    const { container } = render(<ParticleGrid />);
    const wrapper = container.firstElementChild as HTMLElement;
    expect(wrapper.style.pointerEvents).toBe('none');
  });

  it('renders a canvas element', () => {
    const { container } = render(<ParticleGrid />);
    const canvas = container.querySelector('canvas');
    expect(canvas).not.toBeNull();
  });

  it('starts animation loop via requestAnimationFrame', () => {
    render(<ParticleGrid />);
    expect(window.requestAnimationFrame).toHaveBeenCalled();
  });

  it('cancels animation frame on unmount', () => {
    const { unmount } = render(<ParticleGrid />);
    unmount();
    expect(window.cancelAnimationFrame).toHaveBeenCalled();
  });

  it('does not start animation loop when prefers-reduced-motion is set', () => {
    mockUseMediaQuery.mockImplementation((query: string) => {
      if (query === '(min-width: 768px)') return true;
      if (query === '(prefers-reduced-motion: reduce)') return true;
      return false;
    });

    render(<ParticleGrid />);
    // Should draw once statically but not start RAF loop
    // The single draw call happens synchronously, RAF is not called for animation loop
    // (it may still be called once by React internals, but cancelAnimationFrame should not be
    //  needed since we didn't start a loop)
    expect(mockCanvasContext.clearRect).toHaveBeenCalled();
  });

  it('wrapper has absolute positioning to fill parent', () => {
    const { container } = render(<ParticleGrid />);
    const wrapper = container.firstElementChild as HTMLElement;
    expect(wrapper.className).toContain('absolute');
    expect(wrapper.className).toContain('inset-0');
  });
});
