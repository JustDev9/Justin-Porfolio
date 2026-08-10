"use client";

import Link from "next/link";
import { cn } from "@/lib/utils";
import { ActiveNavLink } from "./ActiveNavLink";
import { MobileMenuDialog } from "./MobileMenuDialog";

const NAV_LINKS = [
  { label: "Home", href: "/" },
  { label: "Work", href: "/work" },
  { label: "About", href: "/about" },
  { label: "Contact", href: "/contact" },
] as const;

/**
 * Semantic site header with sticky positioning, primary navigation,
 * active-route indicators (desktop), and accessible mobile menu (< 768px).
 *
 * Desktop (≥768px): Inline nav links with `aria-current="page"` + persistent underline indicator.
 * Mobile (<768px): Hamburger trigger + MobileMenuDialog with full keyboard accessibility.
 */
export function Header() {
  return (
    <header
      role="banner"
      className="sticky top-0 z-50 surface-ink border-b border-hairline"
      style={{ minHeight: "64px" }}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between h-16">
        {/* Logo / Site Name */}
        <Link
          href="/"
          className="font-bold text-lg text-[var(--text-inverse)] hover:text-[var(--accent-light)] transition-colors-fast target-min flex items-center"
          style={{ fontFamily: "var(--font-space-grotesk), sans-serif" }}
        >
          Justin Del Rosario
        </Link>

        {/* Desktop Primary Navigation — visible ≥768px */}
        <nav aria-label="Primary" className="hidden md:flex">
          <ul className="flex items-center gap-1">
            {NAV_LINKS.map((link) => (
              <li key={link.href}>
                <ActiveNavLink
                  href={link.href}
                  className={cn(
                    "px-3 py-2 text-sm font-medium rounded-md",
                    "text-[var(--text-inverse)] hover:text-[var(--accent-light)]",
                    "transition-colors-fast target-min flex items-center"
                  )}
                >
                  {link.label}
                </ActiveNavLink>
              </li>
            ))}
          </ul>
        </nav>

        {/* Mobile Menu — visible <768px */}
        <MobileMenuDialog />
      </div>
    </header>
  );
}
