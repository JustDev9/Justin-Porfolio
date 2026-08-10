"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { ActiveNavLink } from "./ActiveNavLink";

const NAV_LINKS = [
  { label: "Home", href: "/" },
  { label: "Work", href: "/work" },
  { label: "About", href: "/about" },
  { label: "Contact", href: "/contact" },
] as const;

/**
 * Accessible mobile navigation menu (visible below 768px) with:
 * - Named dialog: `role="dialog"`, `aria-modal="true"`, `aria-label="Navigation menu"`
 * - Trigger button: accessible name "Menu"/"Close menu", `aria-controls`, `aria-expanded`
 * - First-control focus on open
 * - Tab containment (focus trap) within the dialog
 * - Escape closes and returns focus to the trigger button
 * - `inert` background (main + footer) when open
 * - Close-before-route-focus pattern (menu closes FIRST, then navigation)
 * - Complete cleanup on unmount
 * - Min 44×44 touch targets on all interactive elements
 */
export function MobileMenuDialog() {
  const [isOpen, setIsOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const previousPathnameRef = useRef(pathname);

  // Close menu on route change (close-before-route-focus)
  useEffect(() => {
    if (previousPathnameRef.current !== pathname) {
      setIsOpen(false);
      previousPathnameRef.current = pathname;
    }
  }, [pathname]);

  // Focus management: move focus to first focusable element on open
  useEffect(() => {
    if (isOpen) {
      requestAnimationFrame(() => {
        const firstFocusable = dialogRef.current?.querySelector<HTMLElement>(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        firstFocusable?.focus();
      });
    }
  }, [isOpen]);

  // Apply inert to main content and footer when menu is open
  useEffect(() => {
    const mainContent = document.getElementById("main-content");
    const footer = document.querySelector("footer");

    if (isOpen) {
      mainContent?.setAttribute("inert", "");
      footer?.setAttribute("inert", "");
      document.body.style.overflow = "hidden";
    } else {
      mainContent?.removeAttribute("inert");
      footer?.removeAttribute("inert");
      document.body.style.overflow = "";
    }

    return () => {
      mainContent?.removeAttribute("inert");
      footer?.removeAttribute("inert");
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  const closeMenu = useCallback(() => {
    setIsOpen(false);
    // Return focus to trigger button after close
    requestAnimationFrame(() => {
      triggerRef.current?.focus();
    });
  }, []);

  // Keyboard handling: Escape to close, Tab trap
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        closeMenu();
        return;
      }

      if (e.key === "Tab") {
        const dialog = dialogRef.current;
        if (!dialog) return;

        const focusableElements = dialog.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );

        if (focusableElements.length === 0) return;

        const firstEl = focusableElements[0];
        const lastEl = focusableElements[focusableElements.length - 1];

        if (e.shiftKey) {
          // Shift+Tab from first element wraps to last
          if (document.activeElement === firstEl) {
            e.preventDefault();
            lastEl.focus();
          }
        } else {
          // Tab from last element wraps to first
          if (document.activeElement === lastEl) {
            e.preventDefault();
            firstEl.focus();
          }
        }
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, closeMenu]);

  const handleLinkClick = useCallback(() => {
    // Close menu FIRST before navigation happens (close-before-route-focus)
    setIsOpen(false);
  }, []);

  const toggleMenu = useCallback(() => {
    if (isOpen) {
      closeMenu();
    } else {
      setIsOpen(true);
    }
  }, [isOpen, closeMenu]);

  return (
    <div className="md:hidden">
      {/* Menu trigger button — 44×44 min touch target */}
      <button
        ref={triggerRef}
        type="button"
        onClick={toggleMenu}
        className={cn(
          "flex items-center justify-center rounded-md",
          "text-[var(--text-inverse)] hover:text-[var(--accent-light)]",
          "transition-colors-fast target-min"
        )}
        aria-expanded={isOpen}
        aria-controls="mobile-menu"
        aria-label={isOpen ? "Close menu" : "Menu"}
      >
        {isOpen ? <X size={24} /> : <Menu size={24} />}
      </button>

      {/* Menu dialog overlay — full screen below header */}
      {isOpen && (
        <div
          ref={dialogRef}
          id="mobile-menu"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
          className={cn(
            "fixed inset-x-0 top-16 bottom-0 z-40",
            "bg-[var(--field-ink)]/95 backdrop-blur-md",
            "flex flex-col"
          )}
        >
          {/* Close button inside dialog */}
          <div className="flex justify-end px-4 pt-4">
            <button
              type="button"
              onClick={closeMenu}
              className={cn(
                "flex items-center justify-center rounded-md",
                "text-[var(--text-inverse)] hover:text-[var(--accent-light)]",
                "transition-colors-fast target-min"
              )}
              aria-label="Close navigation menu"
            >
              <X size={24} />
            </button>
          </div>

          {/* Navigation links — 44×44 min touch targets */}
          <nav aria-label="Primary" className="flex-1 px-6 pt-6">
            <ul className="flex flex-col gap-2">
              {NAV_LINKS.map((link) => (
                <li key={link.href}>
                  <ActiveNavLink
                    href={link.href}
                    onClick={handleLinkClick}
                    className={cn(
                      "block px-4 py-3 text-lg font-medium rounded-md",
                      "text-[var(--text-inverse)] hover:text-[var(--accent-light)]",
                      "hover:bg-white/5 transition-colors-fast",
                      "target-min flex items-center"
                    )}
                  >
                    {link.label}
                  </ActiveNavLink>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      )}
    </div>
  );
}
