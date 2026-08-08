import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import ScrollIndicator from './ScrollIndicator';

// Mock framer-motion to avoid animation complexity in tests
vi.mock('framer-motion', () => ({
  motion: {
    div: ({ children, style, className, ...props }: any) => (
      <div
        data-testid="scroll-indicator"
        className={className}
        style={style}
        aria-hidden={props['aria-hidden']}
      >
        {children}
      </div>
    ),
  },
}));

describe('ScrollIndicator', () => {
  let scrollY: number;

  beforeEach(() => {
    scrollY = 0;
    Object.defineProperty(window, 'scrollY', {
      get: () => scrollY,
      configurable: true,
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders with aria-hidden="true"', () => {
    render(<ScrollIndicator />);
    const indicator = screen.getByTestId('scroll-indicator');
    expect(indicator).toHaveAttribute('aria-hidden', 'true');
  });

  it('renders a ChevronDown icon', () => {
    render(<ScrollIndicator />);
    const indicator = screen.getByTestId('scroll-indicator');
    // lucide-react renders an SVG element
    const svg = indicator.querySelector('svg');
    expect(svg).not.toBeNull();
  });

  it('has full opacity at scrollY = 0', () => {
    render(<ScrollIndicator />);
    const indicator = screen.getByTestId('scroll-indicator');
    expect(indicator.style.opacity).toBe('1');
  });

  it('fades out between scrollY 100 and 300', () => {
    render(<ScrollIndicator />);
    const indicator = screen.getByTestId('scroll-indicator');

    // Simulate scroll to 200px (midpoint)
    scrollY = 200;
    fireEvent.scroll(window);

    expect(Number(indicator.style.opacity)).toBeCloseTo(0.5, 1);
  });

  it('is fully transparent at scrollY >= 300', () => {
    render(<ScrollIndicator />);
    const indicator = screen.getByTestId('scroll-indicator');

    scrollY = 300;
    fireEvent.scroll(window);

    expect(Number(indicator.style.opacity)).toBe(0);
  });

  it('stays at full opacity when scrollY <= 100', () => {
    render(<ScrollIndicator />);
    const indicator = screen.getByTestId('scroll-indicator');

    scrollY = 50;
    fireEvent.scroll(window);

    expect(Number(indicator.style.opacity)).toBe(1);
  });

  it('uses text-text-secondary color class', () => {
    render(<ScrollIndicator />);
    const indicator = screen.getByTestId('scroll-indicator');
    expect(indicator.className).toContain('text-text-secondary');
  });

  it('is positioned absolute at bottom', () => {
    render(<ScrollIndicator />);
    const indicator = screen.getByTestId('scroll-indicator');
    expect(indicator.className).toContain('absolute');
    expect(indicator.className).toContain('bottom-8');
  });
});
