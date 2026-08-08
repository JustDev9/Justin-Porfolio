'use client';

import { cn } from '@/lib/utils';

interface GradientBlobsProps {
  className?: string;
}

/**
 * GradientBlobs — animated decorative gradient circles that orbit slowly
 * behind page content. Uses CSS keyframe animations for smooth, continuous
 * motion without JavaScript overhead.
 *
 * Dark mode: indigo + slate-blue blobs at 10-15% opacity
 * Light mode: indigo + sky-blue blobs at 5-10% opacity
 *
 * Purely decorative — pointer-events disabled and hidden from assistive tech.
 *
 * Validates: Requirements 7.5
 */
export function GradientBlobs({ className }: GradientBlobsProps) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        'pointer-events-none absolute inset-0 z-0 overflow-hidden',
        className
      )}
    >
      {/* Blob 1 — Indigo, top-left area */}
      <div
        className={cn(
          'absolute -top-20 -left-20 h-[400px] w-[400px] rounded-full blur-3xl',
          'animate-blob-orbit-1',
          'bg-[rgba(79,70,229,0.07)] dark:bg-[rgba(99,102,241,0.12)]'
        )}
      />

      {/* Blob 2 — Slate-blue / Sky-blue, bottom-right area */}
      <div
        className={cn(
          'absolute -bottom-32 -right-20 h-[450px] w-[450px] rounded-full blur-3xl',
          'animate-blob-orbit-2',
          'bg-[rgba(56,189,248,0.06)] dark:bg-[rgba(100,116,139,0.1)]'
        )}
      />

      {/* Blob 3 — Subtle accent, center-right area */}
      <div
        className={cn(
          'absolute top-1/3 right-1/4 h-[350px] w-[350px] rounded-full blur-3xl',
          'animate-blob-orbit-3',
          'bg-[rgba(79,70,229,0.05)] dark:bg-[rgba(99,102,241,0.08)]'
        )}
      />
    </div>
  );
}
