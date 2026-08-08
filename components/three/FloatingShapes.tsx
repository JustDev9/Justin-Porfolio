'use client';

import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { mousePositionRef } from './MouseTracker';

interface ShapeConfig {
  geometry: 'icosahedron' | 'torus' | 'octahedron' | 'tetrahedron' | 'dodecahedron';
  position: [number, number, number];
  scale: number;
  speed: number;
  rotationSpeed: [number, number, number];
  floatAmplitude: number;
  opacity: number;
}

const SHAPE_CONFIGS: ShapeConfig[] = [
  {
    geometry: 'icosahedron',
    position: [-3.5, 1.5, -2],
    scale: 0.8,
    speed: 0.6,
    rotationSpeed: [0.003, 0.005, 0.002],
    floatAmplitude: 0.4,
    opacity: 0.2,
  },
  {
    geometry: 'torus',
    position: [3.2, -1.2, -3],
    scale: 0.6,
    speed: 0.8,
    rotationSpeed: [0.004, 0.002, 0.006],
    floatAmplitude: 0.3,
    opacity: 0.15,
  },
  {
    geometry: 'octahedron',
    position: [-2, -2, -1.5],
    scale: 0.5,
    speed: 1.0,
    rotationSpeed: [0.005, 0.003, 0.004],
    floatAmplitude: 0.5,
    opacity: 0.25,
  },
  {
    geometry: 'tetrahedron',
    position: [2.5, 2, -2.5],
    scale: 0.7,
    speed: 0.7,
    rotationSpeed: [0.002, 0.006, 0.003],
    floatAmplitude: 0.35,
    opacity: 0.1,
  },
  {
    geometry: 'dodecahedron',
    position: [0.5, -2.5, -4],
    scale: 0.4,
    speed: 0.9,
    rotationSpeed: [0.006, 0.004, 0.005],
    floatAmplitude: 0.45,
    opacity: 0.3,
  },
];

interface FloatingShapeProps {
  config: ShapeConfig;
  isDark: boolean;
}

function FloatingShape({ config, isDark }: FloatingShapeProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const initialY = config.position[1];

  const geometry = useMemo(() => {
    switch (config.geometry) {
      case 'icosahedron':
        return new THREE.IcosahedronGeometry(1, 0);
      case 'torus':
        return new THREE.TorusGeometry(1, 0.3, 8, 16);
      case 'octahedron':
        return new THREE.OctahedronGeometry(1, 0);
      case 'tetrahedron':
        return new THREE.TetrahedronGeometry(1, 0);
      case 'dodecahedron':
        return new THREE.DodecahedronGeometry(1, 0);
      default:
        return new THREE.IcosahedronGeometry(1, 0);
    }
  }, [config.geometry]);

  // Theme-aware wireframe color
  // Dark mode: lighter indigo wireframe, Light mode: darker indigo wireframe
  const color = isDark ? '#818cf8' : '#4338ca';

  useFrame((state) => {
    if (!meshRef.current) return;

    const time = state.clock.elapsedTime;
    const mouse = mousePositionRef.current;

    // Sinusoidal float motion
    meshRef.current.position.y =
      initialY + Math.sin(time * config.speed) * config.floatAmplitude;
    meshRef.current.position.x =
      config.position[0] + Math.cos(time * config.speed * 0.5) * 0.2;

    // Continuous rotation
    meshRef.current.rotation.x += config.rotationSpeed[0];
    meshRef.current.rotation.y += config.rotationSpeed[1];
    meshRef.current.rotation.z += config.rotationSpeed[2];

    // Mouse position adds rotational offset
    meshRef.current.rotation.x += mouse.y * 0.002;
    meshRef.current.rotation.y += mouse.x * 0.002;
  });

  return (
    <mesh
      ref={meshRef}
      geometry={geometry}
      position={config.position}
      scale={config.scale}
    >
      <meshBasicMaterial
        color={color}
        wireframe
        transparent
        opacity={config.opacity}
      />
    </mesh>
  );
}

interface FloatingShapesProps {
  isDark: boolean;
}

export function FloatingShapes({ isDark }: FloatingShapesProps) {
  return (
    <group>
      {SHAPE_CONFIGS.map((config, index) => (
        <FloatingShape key={index} config={config} isDark={isDark} />
      ))}
    </group>
  );
}
