import Link from "next/link";

const FOOTER_LINKS = [
  { label: "Home", href: "/" },
  { label: "Work", href: "/work" },
  { label: "About", href: "/about" },
  { label: "Contact", href: "/contact" },
] as const;

/**
 * Semantic site footer with secondary navigation and copyright.
 * Server Component — no client JS required.
 */
export function Footer() {
  return (
    <footer role="contentinfo" className="surface-ink border-t border-hairline py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col items-center gap-6">
        {/* Footer Navigation */}
        <nav aria-label="Footer">
          <ul className="flex flex-wrap items-center justify-center gap-4">
            {FOOTER_LINKS.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="text-sm text-[var(--text-inverse)] hover:text-[var(--accent-light)] transition-colors-fast target-min inline-flex items-center px-2 py-2"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        {/* Copyright */}
        <p className="text-xs text-[var(--text-muted)]">
          &copy; {new Date().getFullYear()} Justin Del Rosario. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
