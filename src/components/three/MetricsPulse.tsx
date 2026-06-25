'use client';

import { useState, useEffect, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';

function Waveform() {
  const lineRef = useRef<THREE.Line>(null);
  const geometryRef = useRef<THREE.BufferGeometry>(null);
  const count = 30;

  useEffect(() => {
    const currentLine = lineRef.current;
    const currentGeometry = geometryRef.current;

    return () => {
      if (currentLine) {
        currentLine.geometry.dispose();
        if (Array.isArray(currentLine.material)) {
          currentLine.material.forEach((m) => m.dispose());
        } else {
          currentLine.material.dispose();
        }
      }
      if (currentGeometry) {
        currentGeometry.dispose();
      }
    };
  }, []);

  useFrame((state) => {
    if (!lineRef.current || !geometryRef.current) return;
    const time = state.clock.getElapsedTime();
    const positionAttribute = geometryRef.current.getAttribute('position') as THREE.BufferAttribute;

    for (let i = 0; i < count; i++) {
      const x = (i / (count - 1)) * 8 - 4; // Map index to [-4, 4] range
      const y = Math.sin(x * 1.5 + time * 3.2) * Math.cos(x * 0.8 + time * 1.6) * 0.8;
      positionAttribute.setX(i, x);
      positionAttribute.setY(i, y);
      positionAttribute.setZ(i, 0);
    }
    positionAttribute.needsUpdate = true;
  });

  return (
    <line ref={lineRef as unknown as React.Ref<SVGLineElement>}>
      <bufferGeometry ref={geometryRef}>
        <bufferAttribute
          attach="attributes-position"
          args={[new Float32Array(count * 3), 3]}
        />
      </bufferGeometry>
      <lineBasicMaterial color="#a855f7" transparent opacity={0.8} />
    </line>
  );
}

export function MetricsPulse() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  return (
    <div className="h-8 w-full select-none pointer-events-none">
      <Canvas
        camera={{ position: [0, 0, 4], fov: 45 }}
        style={{ background: 'transparent' }}
        dpr={[1, 2]}
      >
        <Waveform />
      </Canvas>
    </div>
  );
}
