import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { MagneticButton } from './MagneticButton';

// Mock framer-motion to avoid animation complexity in tests
vi.mock('framer-motion', () => ({
  motion: {
    button: ({ children, style, ...props }: any) => (
      <button {...props} data-testid="magnetic-inner" style={style}>
        {children}
      </button>
    ),
    a: ({ children, style, ...props }: any) => (
      <a {...props} data-testid="magnetic-inner" style={style}>
        {children}
      </a>
    ),
  },
  useMotionValue: (initial: number) => ({
    get: () => initial,
    set: vi.fn(),
  }),
  useSpring: (motionValue: any) => motionValue,
}));

describe('MagneticButton', () => {
  let matchMediaListeners: Array<(e: MediaQueryListEvent) => void>;

  beforeEach(() => {
    matchMediaListeners = [];
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: query === '(min-width: 768px)',
        media: query,
        addEventListener: vi.fn((_, handler) => {
          matchMediaListeners.push(handler);
        }),
        removeEventListener: vi.fn(),
      })),
    });
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('renders children content', () => {
    render(<MagneticButton>Click me</MagneticButton>);
    expect(screen.getByText('Click me')).toBeInTheDocument();
  });

  it('renders as a button by default', () => {
    render(<MagneticButton>Button</MagneticButton>);
    expect(screen.getByTestId('magnetic-inner').tagName).toBe('BUTTON');
  });

  it('renders as an anchor when as="a"', () => {
    render(
      <MagneticButton as="a" href="https://example.com" target="_blank" rel="noopener">
        Link
      </MagneticButton>
    );
    const link = screen.getByTestId('magnetic-inner');
    expect(link.tagName).toBe('A');
    expect(link).toHaveAttribute('href', 'https://example.com');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener');
  });

  it('applies custom className', () => {
    render(<MagneticButton className="bg-indigo-500 px-4">Styled</MagneticButton>);
    const inner = screen.getByTestId('magnetic-inner');
    expect(inner).toHaveClass('bg-indigo-500', 'px-4');
  });

  it('calls onClick handler when clicked', () => {
    const handleClick = vi.fn();
    render(<MagneticButton onClick={handleClick}>Click</MagneticButton>);
    fireEvent.click(screen.getByTestId('magnetic-inner'));
    expect(handleClick).toHaveBeenCalledTimes(1);
  });

  it('renders a wrapper div with padding for proximity detection on desktop', () => {
    const { container } = render(<MagneticButton>Magnetic</MagneticButton>);
    const wrapper = container.querySelector('[data-magnetic-wrapper]');
    expect(wrapper).toBeInTheDocument();
  });

  describe('on mobile (< 768px)', () => {
    beforeEach(() => {
      Object.defineProperty(window, 'matchMedia', {
        writable: true,
        value: vi.fn().mockImplementation((query: string) => ({
          matches: false, // min-width: 768px does NOT match
          media: query,
          addEventListener: vi.fn(),
          removeEventListener: vi.fn(),
        })),
      });
    });

    it('renders as a plain button without magnetic wrapper', () => {
      const { container } = render(<MagneticButton>Mobile</MagneticButton>);
      const wrapper = container.querySelector('[data-magnetic-wrapper]');
      expect(wrapper).not.toBeInTheDocument();
      expect(screen.getByText('Mobile').tagName).toBe('BUTTON');
    });

    it('renders as a plain anchor on mobile when as="a"', () => {
      const { container } = render(
        <MagneticButton as="a" href="/about">
          About
        </MagneticButton>
      );
      const wrapper = container.querySelector('[data-magnetic-wrapper]');
      expect(wrapper).not.toBeInTheDocument();
      const link = screen.getByText('About');
      expect(link.tagName).toBe('A');
      expect(link).toHaveAttribute('href', '/about');
    });
  });
});
