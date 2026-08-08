import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';

// Mock next-themes (used by useTheme hook via ThemeToggle)
const mockSetTheme = vi.fn();
let mockResolvedTheme = 'dark';

vi.mock('next-themes', () => ({
  useTheme: () => ({
    theme: mockResolvedTheme,
    setTheme: mockSetTheme,
    resolvedTheme: mockResolvedTheme,
  }),
}));

// Mock framer-motion
vi.mock('framer-motion', () => ({
  motion: {
    span: ({ children, ...props }: any) => <span {...props}>{children}</span>,
  },
  AnimatePresence: ({ children }: any) => <>{children}</>,
}));

import { Navbar } from './Navbar';

describe('Navbar', () => {
  let observeMock: ReturnType<typeof vi.fn>;
  let disconnectMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    mockResolvedTheme = 'dark';
    mockSetTheme.mockClear();

    // Mock IntersectionObserver using a class
    observeMock = vi.fn();
    disconnectMock = vi.fn();

    class MockIntersectionObserver {
      readonly root = null;
      readonly rootMargin = '';
      readonly thresholds: ReadonlyArray<number> = [];
      constructor(public callback: IntersectionObserverCallback, public options?: IntersectionObserverInit) {}
      observe = observeMock;
      unobserve = vi.fn();
      disconnect = disconnectMock;
      takeRecords = () => [] as IntersectionObserverEntry[];
    }

    global.IntersectionObserver = MockIntersectionObserver as any;

    // Create section elements for IntersectionObserver to find
    const sections = ['hero', 'achievements', 'about', 'projects', 'skills', 'contact'];
    sections.forEach((id) => {
      const el = document.createElement('section');
      el.id = id;
      el.scrollIntoView = vi.fn();
      document.body.appendChild(el);
    });
  });

  afterEach(() => {
    // Clean up section elements
    const sections = ['hero', 'achievements', 'about', 'projects', 'skills', 'contact'];
    sections.forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.remove();
    });
    document.body.style.overflow = '';
  });

  it('renders as a fixed navigation element at the top', () => {
    render(<Navbar />);
    const nav = screen.getByRole('navigation', { name: 'Main navigation' });
    expect(nav).toBeInTheDocument();
    expect(nav.className).toContain('fixed');
    expect(nav.className).toContain('top-0');
    expect(nav.className).toContain('z-50');
  });

  it('has backdrop blur styling for both dark and light modes', () => {
    render(<Navbar />);
    const nav = screen.getByRole('navigation');
    expect(nav.className).toContain('backdrop-blur-md');
    expect(nav.className).toContain('bg-white/80');
    expect(nav.className).toContain('dark:bg-slate-900/80');
  });

  it('renders all navigation links: Home, Achievements, About, Projects, Skills, Contact', () => {
    render(<Navbar />);
    expect(screen.getAllByText('Home').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Achievements').length).toBeGreaterThan(0);
    expect(screen.getAllByText('About').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Projects').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Skills').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Contact').length).toBeGreaterThan(0);
  });

  it('renders the ThemeToggle component', () => {
    render(<Navbar />);
    // ThemeToggle renders a button with aria-label
    const themeButton = screen.getByLabelText(/toggle (dark|light) mode/i);
    expect(themeButton).toBeInTheDocument();
  });

  it('renders hamburger button for mobile with correct aria attributes', () => {
    render(<Navbar />);
    const hamburger = screen.getByLabelText('Open navigation menu');
    expect(hamburger).toBeInTheDocument();
    expect(hamburger).toHaveAttribute('aria-expanded', 'false');
    expect(hamburger).toHaveAttribute('aria-controls', 'mobile-menu');
  });

  it('toggles mobile menu open/closed on hamburger click', () => {
    render(<Navbar />);
    const hamburger = screen.getByLabelText('Open navigation menu');

    // Click to open
    fireEvent.click(hamburger);
    expect(screen.getByLabelText('Close navigation menu')).toBeInTheDocument();

    const mobileMenu = document.getElementById('mobile-menu');
    expect(mobileMenu?.className).toContain('max-h-[400px]');
    expect(mobileMenu?.className).toContain('opacity-100');
  });

  it('closes mobile menu on second hamburger click', () => {
    render(<Navbar />);
    const hamburger = screen.getByLabelText('Open navigation menu');

    // Open
    fireEvent.click(hamburger);
    // Close
    fireEvent.click(screen.getByLabelText('Close navigation menu'));

    expect(screen.getByLabelText('Open navigation menu')).toBeInTheDocument();
    const mobileMenu = document.getElementById('mobile-menu');
    expect(mobileMenu?.className).toContain('max-h-0');
    expect(mobileMenu?.className).toContain('opacity-0');
  });

  it('closes mobile menu when a link is clicked', () => {
    render(<Navbar />);
    const hamburger = screen.getByLabelText('Open navigation menu');
    fireEvent.click(hamburger);

    // Click a link in mobile menu
    const aboutLinks = screen.getAllByText('About');
    // The mobile menu link (second one)
    const mobileAboutLink = aboutLinks[aboutLinks.length - 1];
    fireEvent.click(mobileAboutLink);

    const mobileMenu = document.getElementById('mobile-menu');
    expect(mobileMenu?.className).toContain('max-h-0');
  });

  it('has minimum 44x44px tap target on mobile hamburger button', () => {
    render(<Navbar />);
    const hamburger = screen.getByLabelText('Open navigation menu');
    expect(hamburger.className).toContain('min-w-[44px]');
    expect(hamburger.className).toContain('min-h-[44px]');
  });

  it('renders the brand link linking to #hero', () => {
    render(<Navbar />);
    const brand = screen.getByText('JDR');
    expect(brand).toBeInTheDocument();
    expect(brand).toHaveAttribute('href', '#hero');
  });

  it('sets up IntersectionObservers for all section IDs', () => {
    render(<Navbar />);
    // 6 sections to observe
    expect(observeMock).toHaveBeenCalledTimes(6);
  });

  it('disconnects observers on unmount', () => {
    const { unmount } = render(<Navbar />);
    unmount();
    expect(disconnectMock).toHaveBeenCalled();
  });

  it('navigation links have smooth scroll behavior on click', () => {
    const scrollIntoViewMock = vi.fn();
    const heroEl = document.getElementById('hero')!;
    heroEl.scrollIntoView = scrollIntoViewMock;

    render(<Navbar />);
    const homeLinks = screen.getAllByText('Home');
    fireEvent.click(homeLinks[0]);

    expect(scrollIntoViewMock).toHaveBeenCalledWith({ behavior: 'smooth' });
  });

  it('highlights active section link with accent color class', () => {
    render(<Navbar />);
    // Default active section is 'hero' which maps to 'Home'
    const homeLinks = screen.getAllByText('Home');
    const desktopHomeLink = homeLinks[0];
    expect(desktopHomeLink.className).toContain('text-accent');
    expect(desktopHomeLink).toHaveAttribute('aria-current', 'page');
  });

  it('non-active links have secondary text color', () => {
    render(<Navbar />);
    const aboutLinks = screen.getAllByText('About');
    const desktopAboutLink = aboutLinks[0];
    expect(desktopAboutLink.className).toContain('text-text-secondary');
    expect(desktopAboutLink).not.toHaveAttribute('aria-current');
  });
});
