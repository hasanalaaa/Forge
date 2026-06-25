'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Command } from 'cmdk';
import * as Dialog from '@radix-ui/react-dialog';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  LayoutDashboard,
  Play,
  FileText,
  Activity,
  CheckSquare,
  GitCompare,
  BarChart3,
  Settings,
  Sun,
  Moon,
  Plus,
  PlayCircle,
} from 'lucide-react';
import { useTheme } from '@/hooks/useTheme';
import { cn } from '@/lib/utils';

export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const { resolvedTheme, setTheme } = useTheme();

  // Toggle command palette on Ctrl+K / Cmd+K
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    document.addEventListener('keydown', down);
    return () => document.removeEventListener('keydown', down);
  }, []);

  const runCommand = useCallback((command: () => void) => {
    command();
    setOpen(false);
  }, []);

  const navigate = useCallback(
    (path: string) => {
      runCommand(() => router.push(path));
    },
    [router, runCommand]
  );

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <AnimatePresence>
        {open && (
          <Dialog.Portal forceMount>
            <Dialog.Overlay asChild>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.15 }}
                className="fixed inset-0 z-50 bg-black/60 backdrop-blur-md"
              />
            </Dialog.Overlay>

            <Dialog.Content asChild>
              <div className="fixed inset-x-0 top-[10%] z-50 mx-auto w-full max-w-2xl px-4 outline-none">
                <motion.div
                  initial={{ opacity: 0, y: -20, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -20, scale: 0.98 }}
                  transition={{ duration: 0.2, ease: 'easeOut' }}
                  className={cn(
                    'overflow-hidden rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] shadow-modal'
                  )}
                >
                  <Command className="flex flex-col h-full w-full">
                    {/* Search Input Box */}
                    <div className="flex items-center gap-3 border-b border-[var(--border-default)] px-4 py-3">
                      <Search className="h-5 w-5 shrink-0 text-[var(--text-tertiary)]" />
                      <Command.Input
                        autoFocus
                        placeholder="Search pages, actions, and settings..."
                        className="h-6 w-full bg-transparent text-sm text-[var(--text-primary)] outline-none placeholder:text-[var(--text-tertiary)]"
                      />
                      <kbd className="hidden sm:inline-flex h-5 select-none items-center gap-0.5 rounded border border-[var(--border-strong)] bg-[var(--bg-overlay)] px-1.5 font-mono text-[10px] font-bold text-[var(--text-tertiary)]">
                        ESC
                      </kbd>
                    </div>

                    <Command.List className="max-h-[360px] overflow-y-auto p-2 scrollbar-thin">
                      <Command.Empty className="py-6 text-center text-sm text-[var(--text-tertiary)]">
                        No results found.
                      </Command.Empty>

                      {/* Navigation Group */}
                      <Command.Group
                        heading="Navigation"
                        className="px-2 py-1.5 text-2xs font-bold uppercase tracking-wider text-[var(--text-tertiary)]"
                      >
                        <CommandItem
                          onSelect={() => navigate('/dashboard')}
                          icon={LayoutDashboard}
                          label="Go to Dashboard"
                          shortcut={['G', 'D']}
                        />
                        <CommandItem
                          onSelect={() => navigate('/playground')}
                          icon={Play}
                          label="Open Playground"
                          shortcut={['G', 'P']}
                        />
                        <CommandItem
                          onSelect={() => navigate('/prompts')}
                          icon={FileText}
                          label="View Prompts Library"
                          shortcut={['G', 'L']}
                        />
                        <CommandItem
                          onSelect={() => navigate('/traces')}
                          icon={Activity}
                          label="Inspect Traces"
                          shortcut={['G', 'T']}
                        />
                        <CommandItem
                          onSelect={() => navigate('/evaluations')}
                          icon={CheckSquare}
                          label="Run Evaluations"
                          shortcut={['G', 'E']}
                        />
                        <CommandItem
                          onSelect={() => navigate('/ab-testing')}
                          icon={GitCompare}
                          label="A/B Tests"
                          shortcut={['G', 'A']}
                        />
                        <CommandItem
                          onSelect={() => navigate('/metrics')}
                          icon={BarChart3}
                          label="Analytics & Metrics"
                          shortcut={['G', 'M']}
                        />
                        <CommandItem
                          onSelect={() => navigate('/settings')}
                          icon={Settings}
                          label="Project Settings"
                          shortcut={['G', 'S']}
                        />
                      </Command.Group>

                      {/* Actions Group */}
                      <Command.Group
                        heading="Quick Actions"
                        className="mt-3 px-2 py-1.5 text-2xs font-bold uppercase tracking-wider text-[var(--text-tertiary)]"
                      >
                        <CommandItem
                          onSelect={() => navigate('/prompts/new')}
                          icon={Plus}
                          label="Create New Prompt"
                        />
                        <CommandItem
                          onSelect={() => navigate('/evaluations/new')}
                          icon={PlayCircle}
                          label="Start Evaluation Run"
                        />
                      </Command.Group>

                      {/* Theme Group */}
                      <Command.Group
                        heading="Preferences"
                        className="mt-3 px-2 py-1.5 text-2xs font-bold uppercase tracking-wider text-[var(--text-tertiary)]"
                      >
                        <CommandItem
                          onSelect={() =>
                            runCommand(() =>
                              setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')
                            )
                          }
                          icon={resolvedTheme === 'dark' ? Sun : Moon}
                          label={`Switch to ${resolvedTheme === 'dark' ? 'Light' : 'Dark'} Mode`}
                        />
                      </Command.Group>
                    </Command.List>
                  </Command>
                </motion.div>
              </div>
            </Dialog.Content>
          </Dialog.Portal>
        )}
      </AnimatePresence>
    </Dialog.Root>
  );
}

// Inner helper component for items
interface CommandItemProps {
  onSelect: () => void;
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  shortcut?: string[];
}

function CommandItem({ onSelect, icon: Icon, label, shortcut }: CommandItemProps) {
  return (
    <Command.Item
      onSelect={onSelect}
      className={cn(
        'group flex cursor-pointer select-none items-center justify-between rounded-lg px-2.5 py-2 text-sm text-[var(--text-secondary)] outline-none transition-colors hover:bg-[var(--bg-overlay)] hover:text-[var(--text-primary)]'
      )}
    >
      <div className="flex items-center gap-3">
        <Icon className="h-4 w-4 text-[var(--text-tertiary)] group-hover:text-[var(--text-primary)] transition-colors" />
        <span className="font-medium">{label}</span>
      </div>
      {shortcut && (
        <div className="flex items-center gap-0.5">
          {shortcut.map((key) => (
            <kbd
              key={key}
              className="pointer-events-none select-none rounded bg-[var(--bg-overlay)] border border-[var(--border-subtle)] px-1 font-mono text-[9px] font-bold text-[var(--text-tertiary)]"
            >
              {key}
            </kbd>
          ))}
        </div>
      )}
    </Command.Item>
  );
}
