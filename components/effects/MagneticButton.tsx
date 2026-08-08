'use client';

import { useRef, useState } from 'react';
import { motion, useMotionValue, useSpring } from 'framer-motion';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { cn } from '@/lib/utils';

interface MagneticButtonProps {
  children: React.ReactNode;
  className?: string;
  as?: 'button' | 'a';
  href?: string;
  target?: string;
  rel?: string;
  onClick?: () => void;
}

const PROXIMITY_RADIUS = 80;
const MAX_TRANSLATION = 12;

const springConfig = { damping: 20, stiffness: 300, mass: 0.5 };

/**
 * MagneticButton — a button/link that translates toward the cursor
 * when the pointer is within a proximity radius. Uses spring physics
 * via Framer Motion for smooth, natural movement.
 *
 * Disabled on touch devices / screens < 768px.
 *
 * Validates: Requirements 6.1, 7.5
 */
export function MagneticButton({
  children,
  className,
  as = 'button',
  href,
  target,
  rel,
  onClick,
}: MagneticButtonProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [isInProximity, setIsInProximity] = useState(false);
  const isDesktop = useMediaQuery('(min-width: 768px)');

  const x = useMotionValue(0);
  const y = useMotionValue(0);

  const springX = useSpring(x, springConfig);
  const springY = useSpring(y, springConfig);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isDesktop || !ref.current) return;

    const rect = ref.current.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    const distX = e.clientX - centerX;
    const distY = e.clientY - centerY;
    const distance = Math.sqrt(distX * distX + distY * distY);

    if (distance < PROXIMITY_RADIUS) {
      setIsInProximity(true);
      // Scale translation based on distance — closer means more pull
      const factor = (MAX_TRANSLATION / PROXIMITY_RADIUS);
      x.set(distX * factor);
      y.set(distY * factor);
    } else {
      setIsInProximity(false);
      x.set(0);
      y.set(0);
    }
  };

  const handleMouseLeave = () => {
    setIsInProximity(false);
    x.set(0);
    y.set(0);
  };

  // On mobile/touch, render a plain element with no magnetic behavior
  if (!isDesktop) {
    const Component = as;
    return (
      <Component
        className={className}
        {...(as === 'a' ? { href, target, rel } : {})}
        onClick={onClick}
      >
        {children}
      </Component>
    );
  }

  const MotionComponent = as === 'a' ? motion.a : motion.button;

  return (
    <div
      ref={ref}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="inline-block"
      style={{ padding: PROXIMITY_RADIUS }}
      data-magnetic-wrapper
    >
      <MotionComponent
        className={cn('inline-block', className)}
        style={{ x: springX, y: springY }}
        {...(as === 'a' ? { href, target, rel } : {})}
        onClick={onClick}
        data-magnetic-active={isInProximity}
      >
        {children}
      </MotionComponent>
    </div>
  );
}
