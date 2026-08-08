'use client';

import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useMousePosition } from '@/hooks/useMousePosition';
import { lerp } from '@/lib/utils';

/**
 * MouseTracker provides a lerped mouse position to the 3D scene.
 * It stores the smoothed position in a shared ref that sibling components
 * (like FloatingShapes) can read via the exported ref.
 *
 * The mouse position is normalized from [0,1] to [-1,1] range for 3D use,
 * then lerped each frame for smooth tracking.
 */

// Shared ref for other components to read the lerped mouse position
export const mousePositionRef = { current: new THREE.Vector2(0, 0) };

export function MouseTracker() {
  const mouse = useMousePosition();
  const targetRef = useRef(new THREE.Vector2(0, 0));

  useFrame(() => {
    // Convert from [0,1] to [-1,1] range
    targetRef.current.x = (mouse.x - 0.5) * 2;
    targetRef.current.y = (mouse.y - 0.5) * -2; // Invert Y for 3D convention

    // Lerp for smooth tracking
    mousePositionRef.current.x = lerp(mousePositionRef.current.x, targetRef.current.x, 0.05);
    mousePositionRef.current.y = lerp(mousePositionRef.current.y, targetRef.current.y, 0.05);
  });

  // This component doesn't render anything visible
  return null;
}
