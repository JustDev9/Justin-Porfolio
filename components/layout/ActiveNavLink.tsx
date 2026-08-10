"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

interface ActiveNavLinkProps {
  href: string;
  children: React.ReactNode;
  className?: string;
  activeClassName?: string;
  onClick?: () => void;
}

/**
 * Navigation link with route-aware `aria-current="page"` state
 * and a persistent non-color visual indicator (underline bar).
 *
 * Behavior:
 * - Exactly one link receives `aria-current="page"` at a time.
 * - `/work/*` case-study routes map to the Work link.
 * - The visual indicator is a physical underline bar (NOT color-only) — satisfies WCAG 1.4.1.
 */
export function ActiveNavLink({
  href,
  children,
  className,
  activeClassName,
  onClick,
}: ActiveNavLinkProps) {
  const pathname = usePathname();

  // Home only matches exact "/"; other routes match prefix
  const isActive =
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <Link
      href={href}
      onClick={onClick}
      className={cn(
        "relative",
        isActive && "nav-link-active font-semibold",
        isActive && activeClassName,
        className
      )}
      {...(isActive ? { "aria-current": "page" as const } : {})}
    >
      {children}
    </Link>
  );
}
