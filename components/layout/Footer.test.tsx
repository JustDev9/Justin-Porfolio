import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Footer } from './Footer';

describe('Footer', () => {
  it('renders a semantic <footer> element', () => {
    render(<Footer />);
    const footer = screen.getByRole('contentinfo');
    expect(footer).toBeInTheDocument();
  });

  it('displays the copyright notice with current year', () => {
    render(<Footer />);
    const currentYear = new Date().getFullYear();
    expect(
      screen.getByText(`© ${currentYear} Justin O. Del Rosario. All rights reserved.`)
    ).toBeInTheDocument();
  });

  it('displays a "Built with" note', () => {
    render(<Footer />);
    expect(screen.getByText('Built with Next.js & Tailwind CSS')).toBeInTheDocument();
  });

  it('has correct styling classes for background and border', () => {
    render(<Footer />);
    const footer = screen.getByRole('contentinfo');
    expect(footer.className).toContain('bg-surface');
    expect(footer.className).toContain('border-t');
    expect(footer.className).toContain('border-border');
    expect(footer.className).toContain('py-6');
    expect(footer.className).toContain('text-center');
  });

  it('uses text-sm and text-text-secondary for copyright text', () => {
    render(<Footer />);
    const currentYear = new Date().getFullYear();
    const copyright = screen.getByText(
      `© ${currentYear} Justin O. Del Rosario. All rights reserved.`
    );
    expect(copyright.className).toContain('text-sm');
    expect(copyright.className).toContain('text-text-secondary');
  });
});
