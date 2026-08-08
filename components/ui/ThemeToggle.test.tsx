import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';

// Mock next-themes (used by useTheme hook)
const mockSetTheme = vi.fn();
let mockResolvedTheme = 'dark';

vi.mock('next-themes', () => ({
  useTheme: () => ({
    theme: mockResolvedTheme,
    setTheme: mockSetTheme,
    resolvedTheme: mockResolvedTheme,
  }),
}));

// Mock framer-motion to avoid animation issues in tests
vi.mock('framer-motion', () => ({
  motion: {
    span: ({ children, ...props }: any) => <span {...props}>{children}</span>,
  },
  AnimatePresence: ({ children }: any) => <>{children}</>,
}));

import { ThemeToggle } from './ThemeToggle';

describe('ThemeToggle', () => {
  beforeEach(() => {
    mockResolvedTheme = 'dark';
    mockSetTheme.mockClear();
  });

  it('renders a button with minimum 44x44px tap target classes', () => {
    render(<ThemeToggle />);
    const button = screen.getByRole('button');
    expect(button).toBeInTheDocument();
    expect(button.className).toContain('min-w-[44px]');
    expect(button.className).toContain('min-h-[44px]');
  });

  it('shows Sun icon and "Toggle light mode" aria-label when in dark mode', () => {
    mockResolvedTheme = 'dark';
    render(<ThemeToggle />);
    const button = screen.getByRole('button');
    expect(button).toHaveAttribute('aria-label', 'Toggle light mode');
  });

  it('shows Moon icon and "Toggle dark mode" aria-label when in light mode', () => {
    mockResolvedTheme = 'light';
    render(<ThemeToggle />);
    const button = screen.getByRole('button');
    expect(button).toHaveAttribute('aria-label', 'Toggle dark mode');
  });

  it('calls toggleTheme (sets opposite theme) on click', () => {
    mockResolvedTheme = 'dark';
    render(<ThemeToggle />);
    const button = screen.getByRole('button');
    fireEvent.click(button);
    expect(mockSetTheme).toHaveBeenCalledWith('light');
  });

  it('calls toggleTheme from light to dark on click', () => {
    mockResolvedTheme = 'light';
    render(<ThemeToggle />);
    const button = screen.getByRole('button');
    fireEvent.click(button);
    expect(mockSetTheme).toHaveBeenCalledWith('dark');
  });

  it('accepts and applies custom className', () => {
    render(<ThemeToggle className="custom-class" />);
    const button = screen.getByRole('button');
    expect(button.className).toContain('custom-class');
  });

  it('has transparent background and hover styling classes', () => {
    render(<ThemeToggle />);
    const button = screen.getByRole('button');
    expect(button.className).toContain('bg-transparent');
    expect(button.className).toContain('hover:bg-surface-alt');
    expect(button.className).toContain('rounded-lg');
    expect(button.className).toContain('transition-colors');
  });
});
