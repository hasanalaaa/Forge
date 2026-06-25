import { WebGLScene } from '@/components/three/WebGLScene';
import { NeuralNetScene } from '@/components/three/NeuralNetScene';
import { Hammer } from 'lucide-react';

interface AuthLayoutProps {
  children: React.ReactNode;
}

export default function AuthLayout({ children }: AuthLayoutProps) {
  return (
    <div className="grid min-h-dvh grid-cols-1 md:grid-cols-2 bg-[var(--bg-base)] text-[var(--text-primary)]">
      {/* Left side: Premium Branding & Visual (WebGL/SVG fallback) */}
      <div className="relative hidden flex-col justify-between border-r border-[var(--border-default)] bg-[var(--bg-surface)] p-10 md:flex">
        {/* Subtle grid pattern overlay */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,var(--border-subtle),transparent_70%)]" />
        
        {/* Logo and Brand */}
        <div className="relative z-10 flex items-center gap-2 font-bold select-none">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-[var(--accent-primary)] to-[var(--accent-secondary)] text-white shadow-glow-accent">
            <Hammer className="h-4.5 w-4.5" />
          </div>
          <span className="gradient-text font-black text-lg tracking-wider">FORGE</span>
        </div>

        {/* Neural Network WebGL Scene / Fallback */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none p-16">
          <WebGLScene className="h-full w-full max-w-[500px] max-h-[500px]">
            <NeuralNetScene />
          </WebGLScene>
        </div>

        {/* Testimonial / Slogan */}
        <div className="relative z-10 mt-auto">
          <blockquote className="space-y-2">
            <p className="text-lg font-medium leading-relaxed tracking-tight text-[var(--text-primary)]">
              &ldquo;Obsidian Intelligence represents a quantum leap in prompt reliability. Forge allows us to evaluate, trace, and optimize LLMs at scale with absolute confidence.&rdquo;
            </p>
            <footer className="text-sm font-semibold text-[var(--text-secondary)]">
              Forge Core Engineering Team
            </footer>
          </blockquote>
        </div>
      </div>

      {/* Right side: Interactive Auth Forms Container */}
      <div className="flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-8 shadow-elevated relative overflow-hidden">
          {/* Top accent glow line */}
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[var(--accent-primary)] to-[var(--accent-secondary)]" />
          
          {children}
        </div>
      </div>
    </div>
  );
}
