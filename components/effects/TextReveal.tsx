"use client";

import { useRef, useEffect, useMemo } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  TEXT_STAGGER_DELAY,
  HEADING_REVEAL_DURATION,
  GSAP_EASE,
  scrollTriggerDefaults,
} from "@/lib/animations";

gsap.registerPlugin(ScrollTrigger);

interface TextRevealProps {
  text: string;
  tag: "h1" | "h2" | "h3" | "p" | "span";
  mode: "letter" | "word" | "line";
  staggerDelay?: number;
  duration?: number;
  triggerOnScroll?: boolean;
  className?: string;
}

/**
 * GSAP-powered staggered text reveal animation component.
 * Splits text into letters, words, or lines and animates each segment
 * into view with a stagger effect. Uses ScrollTrigger when triggerOnScroll is true.
 * Respects prefers-reduced-motion by showing text immediately.
 */
export default function TextReveal({
  text,
  tag: Tag,
  mode,
  staggerDelay = TEXT_STAGGER_DELAY,
  duration = HEADING_REVEAL_DURATION,
  triggerOnScroll = true,
  className,
}: TextRevealProps) {
  const containerRef = useRef<HTMLElement>(null);
  const spansRef = useRef<(HTMLSpanElement | null)[]>([]);

  const segments = useMemo(() => splitText(text, mode), [text, mode]);

  useEffect(() => {
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    const spans = spansRef.current.filter(Boolean) as HTMLSpanElement[];

    if (prefersReduced || spans.length === 0) {
      // Show text immediately when reduced motion is preferred
      spans.forEach((span) => {
        span.style.opacity = "1";
        span.style.transform = "translateY(0)";
      });
      return;
    }

    // Set initial hidden state
    gsap.set(spans, { opacity: 0, y: 20 });

    const animationConfig: gsap.TweenVars = {
      opacity: 1,
      y: 0,
      duration,
      stagger: staggerDelay,
      ease: GSAP_EASE.reveal,
    };

    if (triggerOnScroll && containerRef.current) {
      animationConfig.scrollTrigger = {
        trigger: containerRef.current,
        start: scrollTriggerDefaults.start,
        toggleActions: scrollTriggerDefaults.toggleActions,
      };
    }

    const tween = gsap.to(spans, animationConfig);

    return () => {
      tween.kill();
    };
  }, [segments, duration, staggerDelay, triggerOnScroll]);

  return (
    <Tag
      ref={containerRef as React.RefObject<never>}
      className={className}
      aria-label={text}
    >
      {segments.map((segment, index) => (
        <span
          key={`${segment}-${index}`}
          ref={(el) => {
            spansRef.current[index] = el;
          }}
          style={{ display: "inline-block", opacity: 0, transform: "translateY(20px)" }}
          aria-hidden="true"
        >
          {mode === "letter" ? (
            segment === " " ? "\u00A0" : segment
          ) : (
            <>
              {segment}
              {mode === "word" && index < segments.length - 1 && "\u00A0"}
            </>
          )}
        </span>
      ))}
    </Tag>
  );
}

function splitText(text: string, mode: "letter" | "word" | "line"): string[] {
  switch (mode) {
    case "letter":
      return text.split("");
    case "word":
      return text.split(" ");
    case "line":
      return text.split("\n");
  }
}
