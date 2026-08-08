'use client';

import { Sun, Moon } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTheme } from '@/hooks/useTheme';
import { cn } from '@/lib/utils';

interface ThemeToggleProps {
  className?: string;
}

/**
 * Dark/light mode toggle button.
 * Shows Sun icon when in dark mode (to switch to light),
 * Moon icon when in light mode (to switch to dark).
 * Animates icon swap with Framer Motion rotation + scale.
 */
export function ThemeToggle({ className }: ThemeToggleProps) {
  const { resolvedTheme, toggleTheme, mounted } = useTheme();

  const isDark = resolvedTheme === 'dark';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      className={cn(
        'min-w-[44px] min-h-[44px] flex items-center justify-center',
        'bg-transparent hover:bg-surface-alt rounded-lg transition-colors',
        'text-text-primary',
        className
      )}
      aria-label={isDark ? 'Toggle light mode' : 'Toggle dark mode'}
    >
      <AnimatePresence mode="wait" initial={false}>
        {mounted && (
          <motion.span
            key={isDark ? 'sun' : 'moon'}
            initial={{ rotate: -180, scale: 0 }}
            animate={{ rotate: 0, scale: 1 }}
            exit={{ rotate: 180, scale: 0 }}
            transition={{ duration: 0.3, ease: 'easeInOut' }}
            className="flex items-center justify-center"
          >
            {isDark ? <Sun size={20} /> : <Moon size={20} />}
          </motion.span>
        )}
      </AnimatePresence>
    </button>
  );
}
