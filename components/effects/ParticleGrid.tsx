'use client';

import { useRef, useEffect, useCallback } from 'react';
import { useTheme } from '@/hooks/useTheme';
import { useMediaQuery } from '@/hooks/useMediaQuery';

interface Particle {
  baseX: number;
  baseY: number;
  x: number;
  y: number;
  radius: number;
  phase: number;
  speed: number;
}

const DESKTOP_PARTICLE_COUNT = 100;
const MOBILE_PARTICLE_COUNT = 40;
const INTERACTION_RADIUS = 120;
const REPEL_STRENGTH = 30;
const PARALLAX_FACTOR = 0.03;

/**
 * ParticleGrid — a canvas-based responsive particle/grid background effect.
 * Renders small dots in a grid pattern with subtle floating motion,
 * mouse interaction (repulsion), and parallax shift on scroll.
 *
 * Theme-aware: light particles in dark mode, dark particles in light mode.
 * Reduces density on mobile. Respects prefers-reduced-motion.
 *
 * Validates: Requirements 7.5
 */
export function ParticleGrid() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationFrameRef = useRef<number>(0);
  const particlesRef = useRef<Particle[]>([]);
  const mouseRef = useRef({ x: -9999, y: -9999 });
  const scrollRef = useRef(0);
  const dimensionsRef = useRef({ width: 0, height: 0 });

  const { resolvedTheme, mounted } = useTheme();
  const isDesktop = useMediaQuery('(min-width: 768px)');
  const prefersReducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');

  const generateParticles = useCallback(
    (width: number, height: number) => {
      const count = isDesktop ? DESKTOP_PARTICLE_COUNT : MOBILE_PARTICLE_COUNT;
      const particles: Particle[] = [];

      // Distribute particles in a loose grid with slight randomness
      const cols = Math.ceil(Math.sqrt(count * (width / height)));
      const rows = Math.ceil(count / cols);
      const cellWidth = width / cols;
      const cellHeight = height / rows;

      for (let i = 0; i < count; i++) {
        const col = i % cols;
        const row = Math.floor(i / cols);
        // Position within cell + random offset (±30% of cell)
        const baseX =
          col * cellWidth + cellWidth / 2 + (Math.random() - 0.5) * cellWidth * 0.6;
        const baseY =
          row * cellHeight + cellHeight / 2 + (Math.random() - 0.5) * cellHeight * 0.6;

        particles.push({
          baseX,
          baseY,
          x: baseX,
          y: baseY,
          radius: 2 + Math.random(),
          phase: Math.random() * Math.PI * 2,
          speed: 0.3 + Math.random() * 0.4,
        });
      }

      return particles;
    },
    [isDesktop]
  );

  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, time: number) => {
      const { width, height } = dimensionsRef.current;
      ctx.clearRect(0, 0, width, height);

      const isDark = resolvedTheme === 'dark';
      const scrollOffset = scrollRef.current * PARALLAX_FACTOR;

      for (const particle of particlesRef.current) {
        // Floating sine-wave oscillation (skip if reduced motion)
        let offsetX = 0;
        let offsetY = 0;

        if (!prefersReducedMotion) {
          offsetX = Math.sin(time * 0.001 * particle.speed + particle.phase) * 3;
          offsetY = Math.cos(time * 0.001 * particle.speed + particle.phase * 0.7) * 2;
        }

        // Target position with oscillation + parallax scroll
        let targetX = particle.baseX + offsetX;
        let targetY = particle.baseY + offsetY - scrollOffset;

        // Mouse repulsion
        if (!prefersReducedMotion) {
          const dx = targetX - mouseRef.current.x;
          const dy = targetY - mouseRef.current.y;
          const dist = Math.sqrt(dx * dx + dy * dy);

          if (dist < INTERACTION_RADIUS && dist > 0) {
            const force = (INTERACTION_RADIUS - dist) / INTERACTION_RADIUS;
            targetX += (dx / dist) * force * REPEL_STRENGTH;
            targetY += (dy / dist) * force * REPEL_STRENGTH;
          }
        }

        // Smooth lerp toward target
        particle.x += (targetX - particle.x) * 0.08;
        particle.y += (targetY - particle.y) * 0.08;

        // Draw particle
        ctx.beginPath();
        ctx.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2);

        if (isDark) {
          ctx.fillStyle = 'rgba(248, 250, 252, 0.15)'; // white/near-white, low opacity
        } else {
          ctx.fillStyle = 'rgba(30, 41, 59, 0.12)'; // slate-800, low opacity
        }

        ctx.fill();
      }
    },
    [resolvedTheme, prefersReducedMotion]
  );

  const animate = useCallback(
    (time: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      draw(ctx, time);
      animationFrameRef.current = requestAnimationFrame(animate);
    },
    [draw]
  );

  // Handle resize — regenerate particles and update canvas dimensions
  useEffect(() => {
    if (!mounted) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const handleResize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;

      const { width, height } = parent.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;

      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;

      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.scale(dpr, dpr);
      }

      dimensionsRef.current = { width, height };
      particlesRef.current = generateParticles(width, height);
    };

    handleResize();

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [mounted, generateParticles]);

  // Mouse tracking
  useEffect(() => {
    if (!mounted || prefersReducedMotion) return;

    const handleMouseMove = (e: MouseEvent) => {
      const canvas = canvasRef.current;
      if (!canvas) return;

      const rect = canvas.getBoundingClientRect();
      mouseRef.current = {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
      };
    };

    const handleMouseLeave = () => {
      mouseRef.current = { x: -9999, y: -9999 };
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseleave', handleMouseLeave);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseleave', handleMouseLeave);
    };
  }, [mounted, prefersReducedMotion]);

  // Scroll tracking for parallax
  useEffect(() => {
    if (!mounted || prefersReducedMotion) return;

    const handleScroll = () => {
      scrollRef.current = window.scrollY;
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [mounted, prefersReducedMotion]);

  // Animation loop
  useEffect(() => {
    if (!mounted) return;

    // If reduced motion, draw once statically and stop
    if (prefersReducedMotion) {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      draw(ctx, 0);
      return;
    }

    animationFrameRef.current = requestAnimationFrame(animate);

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [mounted, prefersReducedMotion, animate, draw]);

  // Don't render until mounted to avoid hydration mismatch
  if (!mounted) return null;

  return (
    <div
      className="absolute inset-0 w-full h-full overflow-hidden"
      style={{ pointerEvents: 'none' }}
      aria-hidden="true"
    >
      <canvas
        ref={canvasRef}
        className="block w-full h-full"
      />
    </div>
  );
}
