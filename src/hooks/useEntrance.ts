'use client';

import { useEffect, useRef } from 'react';
import gsap from 'gsap';

/**
 * Custom hook to trigger staggered entrance animations using GSAP.
 * Automatically respects user's prefers-reduced-motion media query.
 */
export function useEntrance(selector: string, delay: number = 0, stagger: number = 0.08) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;
    const elements = containerRef.current.querySelectorAll(selector);
    if (elements.length === 0) return;

    // Detect user accessibility preferences for animations
    const prefersReduced = typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false;

    if (prefersReduced) {
      // Set properties immediately to prevent flashing / delays
      gsap.set(elements, { opacity: 1, y: 0, scale: 1 });
      return;
    }

    gsap.fromTo(
      elements,
      { opacity: 0, y: 12, scale: 0.98 },
      {
        opacity: 1,
        y: 0,
        scale: 1,
        duration: 0.45,
        stagger,
        delay,
        ease: 'power2.out',
        clearProps: 'transform',
      }
    );
  }, [selector, delay, stagger]);

  return containerRef;
}
