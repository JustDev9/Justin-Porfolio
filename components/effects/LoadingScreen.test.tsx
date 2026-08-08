import { render, screen, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { LoadingScreen } from './LoadingScreen';

// Mock framer-motion
vi.mock('framer-motion', () => ({
  motion: {
    div: ({ children, ...props }: any) => {
      const { initial, exit, transition, animate, ...rest } = props;
      return <div {...rest}>{children}</div>;
    },
    span: ({ children, ...props }: any) => {
      const { initial, exit, transition, animate, ...rest } = props;
      return <span {...rest}>{children}</span>;
    },
  },
  AnimatePresence: ({ children }: any) => <>{children}</>,
}));

// Mock useFirstVisit hook
const mockMarkVisited = vi.fn();
let mockIsFirstVisit = true;

vi.mock('@/hooks/useFirstVisit', () => ({
  useFirstVisit: () => ({
    isFirstVisit: mockIsFirstVisit,
    markVisited: mockMarkVisited,
  }),
}));

describe('LoadingScreen', () => {
  let matchMediaResult: { matches: boolean };

  beforeEach(() => {
    vi.useFakeTimers();
    mockIsFirstVisit = true;
    mockMarkVisited.mockClear();
    matchMediaResult = { matches: false };

    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: vi.fn().mockImplementation(() => ({
        matches: matchMediaResult.matches,
        media: '',
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      })),
    });

    document.body.style.overflow = '';
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.clearAllMocks();
  });

  it('renders nothing when not first visit', () => {
    mockIsFirstVisit = false;
    const { container } = render(<LoadingScreen />);
    expect(container.innerHTML).toBe('');
  });

  it('renders full-screen overlay on first visit', () => {
    render(<LoadingScreen />);
    const overlay = screen.getByRole('status');
    expect(overlay).toBeInTheDocument();
    expect(overlay).toHaveClass('fixed', 'inset-0', 'z-[100]');
  });

  it('displays initials J, D, R', () => {
    render(<LoadingScreen />);
    // After typewriter animation progresses, letters should be present in DOM
    expect(screen.getByText('J')).toBeInTheDocument();
    expect(screen.getByText('D')).toBeInTheDocument();
    expect(screen.getByText('R')).toBeInTheDocument();
  });

  it('sets overflow hidden on body during animation', () => {
    render(<LoadingScreen />);
    expect(document.body.style.overflow).toBe('hidden');
  });

  it('skips animation and calls markVisited when prefers-reduced-motion is set', () => {
    matchMediaResult.matches = true;
    render(<LoadingScreen />);
    expect(mockMarkVisited).toHaveBeenCalled();
  });

  it('has aria-live="polite" and role="status" on the overlay', () => {
    render(<LoadingScreen />);
    const overlay = screen.getByRole('status');
    expect(overlay).toHaveAttribute('aria-live', 'polite');
    expect(overlay).toHaveAttribute('aria-label', 'Loading animation');
  });

  it('calls markVisited after full animation sequence completes', () => {
    render(<LoadingScreen />);

    // Typewriter phase: 3 letters × 200ms = 600ms
    act(() => { vi.advanceTimersByTime(600); });
    // Pause before split: 200ms
    act(() => { vi.advanceTimersByTime(200); });
    // Split duration: 800ms
    act(() => { vi.advanceTimersByTime(800); });
    // Fade duration: 600ms
    act(() => { vi.advanceTimersByTime(600); });

    expect(mockMarkVisited).toHaveBeenCalled();
  });
});
