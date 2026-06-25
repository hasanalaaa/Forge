'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Play,
  FileText,
  Activity,
  CheckSquare,
  GitCompare,
  BarChart3,
  Settings,
  Hammer,
} from 'lucide-react';
import { WorkspaceSwitcher } from './WorkspaceSwitcher';
import { cn } from '@/lib/utils';
import { WebGLScene } from '@/components/three/WebGLScene';
import { MetricsPulse } from '@/components/three/MetricsPulse';

interface NavItem {
  name: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}

interface NavSection {
  title: string;
  items: NavItem[];
}

const navSections: NavSection[] = [
  {
    title: 'Main',
    items: [
      { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
      { name: 'Playground', href: '/playground', icon: Play },
    ],
  },
  {
    title: 'Data',
    items: [
      { name: 'Prompts', href: '/prompts', icon: FileText },
      { name: 'Traces', href: '/traces', icon: Activity },
      { name: 'Evaluations', href: '/evaluations', icon: CheckSquare },
      { name: 'A/B Testing', href: '/ab-testing', icon: GitCompare },
    ],
  },
  {
    title: 'Analytics',
    items: [
      { name: 'Metrics', href: '/metrics', icon: BarChart3 },
    ],
  },
  {
    title: 'Settings',
    items: [
      { name: 'Settings', href: '/settings', icon: Settings },
    ],
  },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="fixed left-0 top-0 z-40 flex h-dvh w-60 flex-col border-r border-[var(--border-default)] bg-[var(--bg-surface)]">
      {/* Brand Header */}
      <div className="flex h-14 items-center justify-between border-b border-[var(--border-default)] px-4">
        <Link href="/dashboard" className="flex items-center gap-2 font-bold select-none focus-ring rounded">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-[var(--accent-primary)] to-[var(--accent-secondary)] text-white shadow-glow-accent">
            <Hammer className="h-4.5 w-4.5" />
          </div>
          <span className="gradient-text font-black text-lg tracking-wider">FORGE</span>
        </Link>
      </div>

      {/* Workspace Switcher Section */}
      <div className="px-3 py-4">
        <WorkspaceSwitcher />
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 overflow-y-auto px-3 space-y-6 scrollbar-thin">
        {navSections.map((section) => (
          <div key={section.title} className="space-y-1">
            <h4 className="px-3 text-2xs font-bold uppercase tracking-wider text-[var(--text-tertiary)]">
              {section.title}
            </h4>
            <div className="space-y-0.5">
              {section.items.map((item) => {
                const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
                const Icon = item.icon;
                return (
                  <Link
                    key={item.name}
                    href={item.href}
                    data-active={isActive}
                    className={cn(
                      'nav-item flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-all duration-150',
                      'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-overlay)]',
                      'focus-ring'
                    )}
                  >
                    <Icon className={cn('h-4 w-4 shrink-0 transition-colors', isActive ? 'text-[var(--accent-electric)]' : 'group-hover:text-[var(--text-primary)]')} />
                    <span>{item.name}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Footer Metrics Pulse */}
      <div className="p-4 border-t border-[var(--border-default)]">
        <div className="flex flex-col gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 select-none">
          <div className="flex items-center justify-between">
            <span className="text-2xs font-bold uppercase tracking-wider text-[var(--text-tertiary)]">
              System Health
            </span>
            <span className="flex items-center gap-1 text-[var(--accent-tertiary)] text-2xs font-semibold">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent-tertiary)] animate-pulse" />
              Active
            </span>
          </div>
          <div className="h-8 pt-1 overflow-hidden">
            <WebGLScene fallback={
              <div className="flex items-end justify-between gap-1 h-full">
                {[0.4, 0.7, 0.5, 0.9, 0.6, 0.8, 0.4, 0.6, 0.5, 0.7, 0.4, 0.9, 0.7, 0.5, 0.8].map((h, i) => (
                  <span
                    key={i}
                    style={{ height: `${h * 100}%` }}
                    className={cn(
                      'w-1 rounded-full bg-gradient-to-t from-[var(--accent-primary)] to-[var(--accent-secondary)] opacity-40 hover:opacity-100 transition-opacity duration-150',
                      i % 2 === 0 ? 'animate-pulse' : ''
                    )}
                  />
                ))}
              </div>
            }>
              <MetricsPulse />
            </WebGLScene>
          </div>
          <div className="flex justify-between text-2xs text-[var(--text-tertiary)] font-medium">
            <span>Latency: 145ms</span>
            <span>API: 99.9%</span>
          </div>
        </div>
      </div>
    </aside>
  );
}
