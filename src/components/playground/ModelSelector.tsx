'use client';

import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { ChevronDown, Check, Sparkles } from 'lucide-react';
import { usePlaygroundStore } from '@/stores/playgroundStore';
import { cn } from '@/lib/utils';

export function ModelSelector() {
  const { models, toggleModel } = usePlaygroundStore();
  const enabledCount = models.filter((m) => m.enabled).length;

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <button
          className={cn(
            'flex items-center gap-2 rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-all focus-ring outline-none'
          )}
          aria-label="Select models"
        >
          <Sparkles className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
          <span>{enabledCount} {enabledCount === 1 ? 'Model' : 'Models'} Selected</span>
          <ChevronDown className="h-3.5 w-3.5 text-[var(--text-tertiary)]" />
        </button>
      </DropdownMenu.Trigger>

      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="start"
          sideOffset={6}
          className={cn(
            'z-50 w-64 overflow-hidden rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-1.5 shadow-modal animate-scale-in'
          )}
        >
          <DropdownMenu.Label className="px-2 py-1.5 text-2xs font-bold uppercase tracking-wider text-[var(--text-tertiary)]">
            Compare Models
          </DropdownMenu.Label>
          <DropdownMenu.Separator className="my-1 h-px bg-[var(--border-subtle)]" />

          {models.map((model) => (
            <DropdownMenu.CheckboxItem
              key={model.id}
              checked={model.enabled}
              onCheckedChange={() => toggleModel(model.id)}
              className={cn(
                'group relative flex cursor-pointer select-none items-center justify-between rounded-lg px-2.5 py-2 text-sm text-[var(--text-secondary)] outline-none transition-colors hover:bg-[var(--bg-overlay)] hover:text-[var(--text-primary)]'
              )}
            >
              <div className="flex flex-col min-w-0">
                <span className={cn('truncate font-medium', model.enabled && 'text-[var(--text-primary)] font-semibold')}>
                  {model.id}
                </span>
                <span className="text-[var(--text-tertiary)] text-2xs uppercase font-semibold">
                  Provider: {model.provider}
                </span>
              </div>
              {model.enabled && (
                <Check className="h-4 w-4 shrink-0 text-[var(--accent-primary)]" />
              )}
            </DropdownMenu.CheckboxItem>
          ))}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
