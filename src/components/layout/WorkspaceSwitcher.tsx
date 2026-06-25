'use client';

import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { ChevronDown, Plus, Check, Shield } from 'lucide-react';
import { useWorkspaceStore } from '@/stores/workspaceStore';
import { cn } from '@/lib/utils';

export function WorkspaceSwitcher() {
  const { activeWorkspace, workspaces, setActiveWorkspace } = useWorkspaceStore();

  const handleCreateWorkspace = () => {
    // In Phase 1 this is a placeholder or triggers an alert
    alert('Creating workspaces will be fully functional in Phase 4.');
  };

  if (!activeWorkspace) {
    return (
      <div className="flex h-10 w-full items-center justify-between rounded-lg border border-[var(--border-default)] bg-[var(--bg-overlay)] px-3 text-sm text-[var(--text-secondary)] animate-pulse">
        Loading workspace...
      </div>
    );
  }

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <button
          className={cn(
            'flex w-full items-center justify-between gap-2 rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 py-2 text-left text-sm font-medium transition-colors hover:bg-[var(--bg-overlay)] focus-ring'
          )}
          aria-label="Select workspace"
        >
          <div className="flex flex-col min-w-0">
            <span className="truncate text-[var(--text-primary)] font-semibold leading-tight">
              {activeWorkspace.name}
            </span>
            <span className="flex items-center gap-1 text-[var(--text-tertiary)] text-2xs uppercase tracking-wider font-bold">
              <Shield className="h-2.5 w-2.5" />
              {activeWorkspace.plan} Plan
            </span>
          </div>
          <ChevronDown className="h-4 w-4 shrink-0 text-[var(--text-secondary)] transition-transform duration-200" />
        </button>
      </DropdownMenu.Trigger>

      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="start"
          sideOffset={8}
          className={cn(
            'z-50 min-w-[200px] overflow-hidden rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-1.5 shadow-modal animate-scale-in'
          )}
        >
          <DropdownMenu.Label className="px-2 py-1.5 text-2xs font-bold uppercase tracking-wider text-[var(--text-tertiary)]">
            Workspaces
          </DropdownMenu.Label>
          <DropdownMenu.Separator className="my-1 h-px bg-[var(--border-subtle)]" />
          
          <div className="max-h-[240px] overflow-y-auto">
            {workspaces.map((workspace) => {
              const isSelected = workspace.id === activeWorkspace.id;
              return (
                <DropdownMenu.Item
                  key={workspace.id}
                  onClick={() => setActiveWorkspace(workspace)}
                  className={cn(
                    'group relative flex cursor-pointer select-none items-center justify-between rounded-lg px-2.5 py-2 text-sm text-[var(--text-secondary)] outline-none transition-colors hover:bg-[var(--bg-overlay)] hover:text-[var(--text-primary)]'
                  )}
                >
                  <div className="flex flex-col min-w-0">
                    <span className={cn('truncate font-medium', isSelected && 'text-[var(--text-primary)] font-semibold')}>
                      {workspace.name}
                    </span>
                    <span className="text-[var(--text-tertiary)] text-2xs uppercase font-semibold">
                      {workspace.plan} · {workspace.role}
                    </span>
                  </div>
                  {isSelected && (
                    <Check className="h-4 w-4 shrink-0 text-[var(--accent-tertiary)]" />
                  )}
                </DropdownMenu.Item>
              );
            })}
          </div>

          <DropdownMenu.Separator className="my-1 h-px bg-[var(--border-subtle)]" />
          <DropdownMenu.Item
            onClick={handleCreateWorkspace}
            className={cn(
              'group relative flex cursor-pointer select-none items-center gap-2 rounded-lg px-2.5 py-2 text-sm text-[var(--text-secondary)] outline-none transition-colors hover:bg-[var(--bg-overlay)] hover:text-[var(--text-primary)]'
            )}
          >
            <Plus className="h-4 w-4 shrink-0 text-[var(--accent-primary)] group-hover:scale-110 transition-transform" />
            <span className="font-medium text-[var(--text-primary)]">Create Workspace</span>
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
