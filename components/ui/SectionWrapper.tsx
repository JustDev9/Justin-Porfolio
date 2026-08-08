"use client";

import { useRef, useEffect, type ReactNode, type ElementType } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  SECTION_REVEAL_DURATION,
  GSAP_EASE,
  scrollTriggerDefaults,
} from "@/lib/animations";

gsap.registerPlugin(ScrollTrigger);

interface SectionWrapperProps {
  children: ReactNode;
  className?: string;
  id?: string;
  as?: "section" | "div";
}

export default function SectionWrapper({
  children,
  className,
  id,
  as = "section",
}: SectionWrapperProps) {
  const wrapperRef = useRef<HTMLElement>(null);
  const Tag = as as ElementType;

  useEffect(() => {
    const el = wrapperRef.current;
    if (!el) return;

    // Respect prefers-reduced-motion
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (prefersReducedMotion) {
      // Show content immediately — no animation
      gsap.set(el, { opacity: 1, y: 0 });
      return;
    }

    // Set initial state (hidden)
    gsap.set(el, { opacity: 0, y: 30 });

    // Animate on scroll trigger
    const tween = gsap.to(el, {
      opacity: 1,
      y: 0,
      duration: SECTION_REVEAL_DURATION,
      ease: GSAP_EASE.reveal,
      scrollTrigger: {
        trigger: el,
        start: scrollTriggerDefaults.start,
        end: scrollTriggerDefaults.end,
        toggleActions: scrollTriggerDefaults.toggleActions,
      },
    });

    return () => {
      // Clean up ScrollTrigger instance and tween on unmount
      tween.scrollTrigger?.kill();
      tween.kill();
    };
  }, []);

  return (
    <Tag ref={wrapperRef} className={className} id={id}>
      {children}
    </Tag>
  );
}
