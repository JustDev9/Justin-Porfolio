'use client';

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useFirstVisit } from '@/hooks/useFirstVisit';
import { cn } from '@/lib/utils';


/**
 * LoadingScreen — Intro animation displayed on first visit only.
 * Shows a typewriter effect of "JDR" initials, followed by a split reveal
 * and fade-out transition. Total animation ~2.5s.
 *
 * Respects prefers-reduced-motion: skips animation entirely.
 * Manages body overflow and aria-hidden on main content during animation.
 *
 * Validates: Requirements 7.3, 9.5
 */

const INITIALS = ['J', 'D', 'R'];
const TYPEWRITER_DELAY = 200; // ms between each letter
const SPLIT_DURATION = 800; // ms for split reveal
const FADE_DURATION = 600; // ms for fade out
// Remaining time before fade allocated as pause
const PAUSE_BEFORE_SPLIT = 200;

export function LoadingScreen() {
  const { isFirstVisit, markVisited } = useFirstVisit();
  const [phase, setPhase] = useState<'typewriter' | 'split' | 'fadeout' | 'done'>('typewriter');
  const [visibleLetters, setVisibleLetters] = useState(0);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  // Detect prefers-reduced-motion
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mq.matches);

    const handler = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  // If reduced motion is preferred, skip animation immediately
  useEffect(() => {
    if (isFirstVisit && prefersReducedMotion) {
      markVisited();
    }
  }, [isFirstVisit, prefersReducedMotion, markVisited]);

  // Manage body overflow during animation
  useEffect(() => {
    if (!isFirstVisit || prefersReducedMotion) return;

    document.body.style.overflow = 'hidden';
    // Set aria-hidden on main content
    const mainContent = document.getElementById('main-content');
    if (mainContent) {
      mainContent.setAttribute('aria-hidden', 'true');
    }

    return () => {
      document.body.style.overflow = '';
      if (mainContent) {
        mainContent.removeAttribute('aria-hidden');
      }
    };
  }, [isFirstVisit, prefersReducedMotion]);

  // Typewriter animation — reveal letters one by one
  useEffect(() => {
    if (!isFirstVisit || prefersReducedMotion || phase !== 'typewriter') return;

    let letterIndex = 0;
    const interval = setInterval(() => {
      letterIndex++;
      setVisibleLetters(letterIndex);
      if (letterIndex >= INITIALS.length) {
        clearInterval(interval);
        // Pause then transition to split phase
        setTimeout(() => setPhase('split'), PAUSE_BEFORE_SPLIT);
      }
    }, TYPEWRITER_DELAY);

    return () => clearInterval(interval);
  }, [isFirstVisit, prefersReducedMotion, phase]);

  // Split phase timing
  useEffect(() => {
    if (phase !== 'split') return;

    const timer = setTimeout(() => setPhase('fadeout'), SPLIT_DURATION);
    return () => clearTimeout(timer);
  }, [phase]);

  // Fade out phase timing
  useEffect(() => {
    if (phase !== 'fadeout') return;

    const timer = setTimeout(() => {
      setPhase('done');
      markVisited();
      // Clean up body overflow
      document.body.style.overflow = '';
      const mainContent = document.getElementById('main-content');
      if (mainContent) {
        mainContent.removeAttribute('aria-hidden');
      }
    }, FADE_DURATION);
    return () => clearTimeout(timer);
  }, [phase, markVisited]);

  // Don't render if not first visit or reduced motion is preferred
  if (!isFirstVisit || prefersReducedMotion) {
    return null;
  }

  return (
    <AnimatePresence>
      {phase !== 'done' && (
        <motion.div
          key="loading-screen"
          className={cn(
            'fixed inset-0 z-[100] flex items-center justify-center',
            'bg-background'
          )}
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: FADE_DURATION / 1000 }}
          aria-live="polite"
          aria-label="Loading animation"
          role="status"
        >
          <div className="flex items-center gap-1">
            {INITIALS.map((letter, index) => (
              <motion.span
                key={letter + index}
                className={cn(
                  'text-5xl md:text-7xl font-bold text-accent',
                  'select-none'
                )}
                initial={{ opacity: 0, y: 10 }}
                animate={
                  index < visibleLetters
                    ? phase === 'split'
                      ? {
                          opacity: 1,
                          y: 0,
                          scale: 1.2,
                          x: (index - 1) * 20,
                        }
                      : { opacity: 1, y: 0 }
                    : { opacity: 0, y: 10 }
                }
                transition={{
                  duration: phase === 'split' ? SPLIT_DURATION / 1000 : 0.15,
                  ease: [0.16, 1, 0.3, 1],
                }}
              >
                {letter}
              </motion.span>
            ))}
          </div>

          {/* Blinking cursor during typewriter phase */}
          {phase === 'typewriter' && (
            <motion.span
              className="text-5xl md:text-7xl font-light text-accent ml-1"
              animate={{ opacity: [1, 0] }}
              transition={{ duration: 0.6, repeat: Infinity, repeatType: 'reverse' }}
              aria-hidden="true"
            >
              |
            </motion.span>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
