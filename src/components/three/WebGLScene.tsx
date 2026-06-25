'use client';

import { Suspense, type ReactNode } from 'react';
import { useWebGLSupport } from '@/hooks/useWebGLSupport';
import { cn } from '@/lib/utils';

interface WebGLSceneProps {
  children?: ReactNode;
  fallback?: ReactNode;
  className?: string;
}

function DefaultFallback() {
  return (
    <svg
      viewBox="0 0 400 400"
      className="h-full w-full opacity-20"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <radialGradient id="glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="var(--accent-primary)" stopOpacity="0.3" />
          <stop offset="100%" stopColor="transparent" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="200" cy="200" r="180" fill="url(#glow)" />
      {[...Array(20)].map((_, i) => {
        const angle = (i / 20) * Math.PI * 2;
        const x = 200 + Math.cos(angle) * (80 + (i % 3) * 40);
        const y = 200 + Math.sin(angle) * (80 + (i % 3) * 40);
        return <circle key={i} cx={x} cy={y} r="3" fill="var(--accent-primary)" opacity={0.3 + (i % 3) * 0.2} />;
      })}
      {[...Array(15)].map((_, i) => {
        const a1 = (i / 15) * Math.PI * 2;
        const a2 = ((i + 3) / 15) * Math.PI * 2;
        const r1 = 80 + (i % 3) * 40;
        const r2 = 80 + ((i + 3) % 3) * 40;
        return (
          <line
            key={`l${i}`}
            x1={200 + Math.cos(a1) * r1}
            y1={200 + Math.sin(a1) * r1}
            x2={200 + Math.cos(a2) * r2}
            y2={200 + Math.sin(a2) * r2}
            stroke="var(--accent-primary)"
            strokeOpacity="0.15"
            strokeWidth="1"
          />
        );
      })}
    </svg>
  );
}

export function WebGLScene({ children, fallback, className }: WebGLSceneProps) {
  const webglSupported = useWebGLSupport();

  if (!webglSupported) {
    return <div className={cn('relative', className)}>{fallback ?? <DefaultFallback />}</div>;
  }

  return (
    <Suspense
      fallback={<div className={cn('relative', className)}>{fallback ?? <DefaultFallback />}</div>}
    >
      <div className={cn('relative', className)}>{children}</div>
    </Suspense>
  );
}
