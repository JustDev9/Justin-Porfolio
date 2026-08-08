"use client";

import { useRef, useEffect } from "react";
import { cn } from "@/lib/utils";
import { IDCardContent } from "@/components/hero/IDCardContent";

export interface IDCardProps {
  name: string;
  title: string;
  imageSrc?: string;
  imageAlt: string;
}

/**
 * IDCard — Conference badge-style card with swing animation on load
 * and GSAP ScrollTrigger scroll-away behavior.
 *
 * Validates: Requirements 1.1, 1.3, 1.4, 7.3
 */
export default function IDCard({ name, title, imageSrc, imageAlt }: IDCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const prefersReducedMotion =
    typeof window !== "undefined"
      ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
      : false;

  useEffect(() => {
    if (prefersReducedMotion || !cardRef.current) return;

    let ctx: ReturnType<typeof import("gsap")["gsap"]["context"]> | undefined;

    async function initScrollAnimation() {
      const { gsap } = await import("gsap");
      const { ScrollTrigger } = await import("gsap/ScrollTrigger");
      gsap.registerPlugin(ScrollTrigger);

      if (!cardRef.current) return;

      ctx = gsap.context(() => {
        gsap.to(cardRef.current, {
          y: -100,
          scale: 0.6,
          opacity: 0,
          ease: "power2.inOut",
          scrollTrigger: {
            trigger: cardRef.current,
            start: "top top",
            end: "+=50%",
            scrub: 1,
          },
        });
      }, cardRef);
    }

    initScrollAnimation();

    return () => {
      ctx?.revert();
    };
  }, [prefersReducedMotion]);

  return (
    <div
      ref={cardRef}
      className={cn(
        "relative origin-top mx-auto",
        "w-full max-w-[320px]",
        "sm:max-w-[320px]",
        // Conference badge styling
        "bg-surface rounded-2xl shadow-xl border border-border",
        // Drop shadow that shifts slightly
        "shadow-2xl",
        // Swing animation (respects reduced motion via Tailwind)
        !prefersReducedMotion && "animate-swing",
        // Reduced motion: no animation
        "motion-reduce:animate-none"
      )}
      role="presentation"
    >
      {/* Notch at top — lanyard attachment point */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2">
        <div
          className={cn(
            "w-8 h-4 rounded-b-full",
            "bg-surface border border-border border-t-0"
          )}
        />
      </div>

      {/* Hole/slot where the lanyard clips through */}
      <div className="flex justify-center pt-4">
        <div className="w-6 h-3 rounded-full bg-background border border-border" />
      </div>

      {/* Card content */}
      <IDCardContent
        name={name}
        title={title}
        imageSrc={imageSrc}
        imageAlt={imageAlt}
      />
    </div>
  );
}
