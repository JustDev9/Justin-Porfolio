'use client';

import { useEffect } from 'react';
import { motion, useSpring } from 'framer-motion';
import { useCursor } from '@/providers/CursorProvider';
import { cn } from '@/lib/utils';

/**
 * Custom animated cursor with dot + ring following the mouse.
 * Ring expands on hover over interactive elements, morphs to text-select bar on text hover.
 * Hidden on touch devices and mobile (< 768px).
 * Uses mix-blend-mode: difference for visibility on any background.
 *
 * Validates: Requirements 7.5
 */
export default function CustomCursor() {
  const { cursor, isEnabled } = useCursor();

  // Spring-based position for the ring (trails with delay)
  const ringX = useSpring(0, { stiffness: 150, damping: 20, mass: 0.5 });
  const ringY = useSpring(0, { stiffness: 150, damping: 20, mass: 0.5 });

  // Dot follows cursor instantly (tighter spring)
  const dotX = useSpring(0, { stiffness: 400, damping: 30, mass: 0.2 });
  const dotY = useSpring(0, { stiffness: 400, damping: 30, mass: 0.2 });

  // Update spring targets when cursor moves
  useEffect(() => {
    dotX.set(cursor.x);
    dotY.set(cursor.y);
    ringX.set(cursor.x);
    ringY.set(cursor.y);
  }, [cursor.x, cursor.y, dotX, dotY, ringX, ringY]);

  // Add/remove class on body to hide native cursor when custom cursor is active
  useEffect(() => {
    if (isEnabled) {
      document.body.classList.add('custom-cursor-active');
    } else {
      document.body.classList.remove('custom-cursor-active');
    }

    return () => {
      document.body.classList.remove('custom-cursor-active');
    };
  }, [isEnabled]);

  // Don't render on touch devices or when disabled
  if (!isEnabled) {
    return null;
  }

  const isHoveringInteractive =
    cursor.isHovering &&
    (cursor.hoverType === 'link' || cursor.hoverType === 'button');
  const isHoveringText = cursor.isHovering && cursor.hoverType === 'text';

  return (
    <>
      {/* Dot — 8px circle that follows cursor closely */}
      <motion.div
        className={cn(
          'fixed top-0 left-0 pointer-events-none z-50 rounded-full bg-accent',
          'mix-blend-difference',
          'hidden md:block'
        )}
        style={{
          x: dotX,
          y: dotY,
          translateX: '-50%',
          translateY: '-50%',
          width: 8,
          height: 8,
        }}
        animate={{
          scale: isHoveringInteractive ? 0.5 : isHoveringText ? 0 : 1,
        }}
        transition={{ type: 'spring', stiffness: 300, damping: 20 }}
        aria-hidden="true"
      />

      {/* Ring — 40px circle (border only) that trails the cursor */}
      <motion.div
        className={cn(
          'fixed top-0 left-0 pointer-events-none z-50',
          'mix-blend-difference',
          'hidden md:block'
        )}
        style={{
          x: ringX,
          y: ringY,
          translateX: '-50%',
          translateY: '-50%',
        }}
        animate={{
          width: isHoveringInteractive ? 60 : isHoveringText ? 2 : 40,
          height: isHoveringInteractive ? 60 : isHoveringText ? 24 : 40,
          borderRadius: isHoveringText ? '2px' : '50%',
        }}
        transition={{ type: 'spring', stiffness: 200, damping: 20 }}
        aria-hidden="true"
      >
        <div
          className={cn(
            'w-full h-full rounded-full border-2 border-accent',
            isHoveringText && 'rounded-none bg-accent border-0'
          )}
        />
      </motion.div>
    </>
  );
}
