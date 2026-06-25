'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { Settings, Users, Key, Webhook } from 'lucide-react';

export function SettingsTabs() {
  const pathname = usePathname();

  const tabs = [
    { name: 'General & Profile', href: '/settings', icon: Settings },
    { name: 'Team Members', href: '/settings/members', icon: Users },
    { name: 'API Keys & Tokens', href: '/settings/api-tokens', icon: Key },
    { name: 'Webhooks Console', href: '/settings/webhooks', icon: Webhook },
  ];

  return (
    <div className="flex border-b border-[var(--border-default)] mb-6 select-none overflow-x-auto scrollbar-none gap-1 shrink-0">
      {tabs.map((tab) => {
        const isActive = pathname === tab.href;
        const Icon = tab.icon;
        return (
          <Link
            key={tab.name}
            href={tab.href}
            className={cn(
              'flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold border-b-2 tracking-wide transition-all duration-150 outline-none',
              isActive
                ? 'border-[var(--accent-primary)] text-[var(--accent-electric)]'
                : 'border-transparent text-[var(--text-tertiary)] hover:text-[var(--text-secondary)] hover:border-[var(--border-default)]'
            )}
          >
            <Icon className="h-3.5 w-3.5" />
            {tab.name}
          </Link>
        );
      })}
    </div>
  );
}
