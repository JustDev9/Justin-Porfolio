import { cn } from '@/lib/utils';

/**
 * Simple footer with copyright notice and a subtle "Built with" note.
 * Uses semantic <footer> element for accessibility.
 */
export function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer
      className={cn(
        'bg-surface border-t border-border',
        'py-6 text-center'
      )}
    >
      <p className="text-sm text-text-secondary">
        &copy; {currentYear} Justin O. Del Rosario. All rights reserved.
      </p>
      <p className="mt-2 text-xs text-text-tertiary">
        Built with Next.js &amp; Tailwind CSS
      </p>
    </footer>
  );
}
