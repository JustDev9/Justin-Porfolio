'use client';

import { Suspense, Component, ReactNode } from 'react';
import { Canvas } from '@react-three/fiber';
import dynamic from 'next/dynamic';
import { FloatingShapes } from './FloatingShapes';
import { MouseTracker } from './MouseTracker';
import { useTheme } from '@/hooks/useTheme';

/**
 * Error boundary to catch WebGL/Canvas failures.
 * If WebGL is unavailable, renders nothing — parent handles fallback.
 */
interface ErrorBoundaryState {
  hasError: boolean;
}

class WebGLErrorBoundary extends Component<
  { children: ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      // Fallback: render nothing, parent handles gradient background
      return null;
    }
    return this.props.children;
  }
}

function HeroSceneContent() {
  const { resolvedTheme, mounted } = useTheme();

  // Don't render until mounted to avoid hydration mismatch
  if (!mounted) return null;

  const isDark = resolvedTheme === 'dark';

  return (
    <WebGLErrorBoundary>
      <Canvas
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          background: 'transparent',
          pointerEvents: 'none',
        }}
        gl={{ alpha: true, antialias: true }}
        camera={{ position: [0, 0, 5], fov: 60 }}
        aria-hidden="true"
      >
        <Suspense fallback={null}>
          <FloatingShapes isDark={isDark} />
          <MouseTracker />
        </Suspense>
      </Canvas>
    </WebGLErrorBoundary>
  );
}

// Export the component directly for use within the dynamic wrapper
export default HeroSceneContent;

/**
 * Dynamic import wrapper for code splitting.
 * SSR disabled since Three.js requires browser APIs (WebGL).
 */
export const DynamicHeroScene = dynamic(
  () => import('./HeroScene'),
  { ssr: false }
);
