'use client';

import { useState, useEffect, useRef, useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';

function Network() {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const lineRef = useRef<THREE.LineSegments>(null);
  const geometryRef = useRef<THREE.BufferGeometry>(null);
  
  const count = 40;
  const maxLines = 150;

  // Generate particle positions and velocities
  const [positions, velocities] = useMemo<[Float32Array, Float32Array]>(() => {
    const pos = new Float32Array(count * 3);
    const vel = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 8;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 8;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 8;

      vel[i * 3] = (Math.random() - 0.5) * 0.015;
      vel[i * 3 + 1] = (Math.random() - 0.5) * 0.015;
      vel[i * 3 + 2] = (Math.random() - 0.5) * 0.015;
    }
    return [pos, vel] as const;
  }, [count]);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  
  // Pre-allocate lines positions array to avoid garbage collection memory overhead
  const linePositions = useMemo(() => new Float32Array(maxLines * 2 * 3), [maxLines]);

  // Track mouse coordinates for subtle parallax
  const mouse = useRef({ x: 0, y: 0 });
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      mouse.current.x = (e.clientX / window.innerWidth) - 0.5;
      mouse.current.y = (e.clientY / window.innerHeight) - 0.5;
    };
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  useFrame((state) => {
    if (!meshRef.current) return;

    const time = state.clock.getElapsedTime();

    // Subtle automatic rotation + mouse parallax influence
    meshRef.current.rotation.y = time * 0.04 + mouse.current.x * 0.4;
    meshRef.current.rotation.x = time * 0.015 + mouse.current.y * 0.4;

    if (lineRef.current) {
      lineRef.current.rotation.y = meshRef.current.rotation.y;
      lineRef.current.rotation.x = meshRef.current.rotation.x;
    }

    const maxDistance = 3.0;
    let lineCount = 0;

    for (let i = 0; i < count; i++) {
      const idx0 = i * 3;
      const idx1 = i * 3 + 1;
      const idx2 = i * 3 + 2;

      const p0 = positions[idx0];
      const p1 = positions[idx1];
      const p2 = positions[idx2];
      
      const v0 = velocities[idx0];
      const v1 = velocities[idx1];
      const v2 = velocities[idx2];

      if (
        p0 === undefined ||
        p1 === undefined ||
        p2 === undefined ||
        v0 === undefined ||
        v1 === undefined ||
        v2 === undefined
      ) {
        continue;
      }

      // Move particle
      const px = p0 + v0;
      const py = p1 + v1;
      const pz = p2 + v2;

      let vx = v0;
      let vy = v1;
      let vz = v2;

      // Bounce checks
      if (Math.abs(px) > 4) {
        vx *= -1;
        velocities[idx0] = vx;
      }
      if (Math.abs(py) > 4) {
        vy *= -1;
        velocities[idx1] = vy;
      }
      if (Math.abs(pz) > 4) {
        vz *= -1;
        velocities[idx2] = vz;
      }

      positions[idx0] = px;
      positions[idx1] = py;
      positions[idx2] = pz;

      // Pulsing nodes
      const scale = (Math.sin(time * 2.5 + i) + 1) * 0.5 * 0.12 + 0.06;

      dummy.position.set(px, py, pz);
      dummy.scale.setScalar(scale);
      dummy.updateMatrix();
      meshRef.current.setMatrixAt(i, dummy.matrix);

      // 3. Line connections (avoiding nested allocation)
      for (let j = i + 1; j < count; j++) {
        if (lineCount >= maxLines) break;

        const dx = positions[j * 3]! - px;
        const dy = positions[j * 3 + 1]! - py;
        const dz = positions[j * 3 + 2]! - pz;
        const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);

        if (dist < maxDistance) {
          const idx = lineCount * 6;
          linePositions[idx] = px;
          linePositions[idx + 1] = py;
          linePositions[idx + 2] = pz;
          linePositions[idx + 3] = positions[j * 3]!;
          linePositions[idx + 4] = positions[j * 3 + 1]!;
          linePositions[idx + 5] = positions[j * 3 + 2]!;
          lineCount++;
        }
      }
    }

    meshRef.current.instanceMatrix.needsUpdate = true;

    // Update line geometry draw range and coordinates
    if (lineRef.current && geometryRef.current) {
      const positionAttr = geometryRef.current.getAttribute('position') as THREE.BufferAttribute;
      positionAttr.copyArray(linePositions);
      positionAttr.needsUpdate = true;
      geometryRef.current.setDrawRange(0, lineCount * 2);
    }
  });

  // Cleanup geometries/materials manually on unmount to prevent leaks
  useEffect(() => {
    const currentMesh = meshRef.current;
    const currentGeometry = geometryRef.current;
    const currentLine = lineRef.current;

    return () => {
      if (currentMesh) {
        currentMesh.geometry.dispose();
        if (Array.isArray(currentMesh.material)) {
          currentMesh.material.forEach((m) => m.dispose());
        } else {
          currentMesh.material.dispose();
        }
      }
      if (currentGeometry) {
        currentGeometry.dispose();
      }
      if (currentLine) {
        if (Array.isArray(currentLine.material)) {
          currentLine.material.forEach((m) => m.dispose());
        } else {
          currentLine.material.dispose();
        }
      }
    };
  }, []);

  return (
    <>
      <instancedMesh ref={meshRef} args={[null as unknown as THREE.BufferGeometry, null as unknown as THREE.Material, count]}>
        <sphereGeometry args={[0.2, 8, 8]} />
        <meshBasicMaterial color="#a855f7" transparent opacity={0.6} />
      </instancedMesh>
      <lineSegments ref={lineRef}>
        <bufferGeometry ref={geometryRef}>
          <bufferAttribute
            attach="attributes-position"
            args={[new Float32Array(maxLines * 2 * 3), 3]}
          />
        </bufferGeometry>
        <lineBasicMaterial color="#a855f7" transparent opacity={0.12} />
      </lineSegments>
    </>
  );
}

export function NeuralNetScene() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  return (
    <div className="h-full w-full relative">
      <Canvas camera={{ position: [0, 0, 8], fov: 60 }} dpr={[1, 2]}>
        <Network />
      </Canvas>
    </div>
  );
}
