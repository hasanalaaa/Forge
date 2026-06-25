'use client';

import * as AlertDialog from '@radix-ui/react-alert-dialog';
import { cn } from '@/lib/utils';

interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: () => void;
  variant?: 'default' | 'destructive';
}

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  onConfirm,
  variant = 'default',
}: ConfirmDialogProps) {
  return (
    <AlertDialog.Root open={open} onOpenChange={onOpenChange}>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm animate-fade-in" />
        <AlertDialog.Content className={cn(
          'fixed left-1/2 top-1/2 z-50 w-full max-w-md -translate-x-1/2 -translate-y-1/2',
          'rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-6',
          'shadow-modal animate-scale-in'
        )}>
          <AlertDialog.Title className="text-lg font-semibold text-[var(--text-primary)]">
            {title}
          </AlertDialog.Title>
          <AlertDialog.Description className="mt-2 text-sm text-[var(--text-secondary)]">
            {description}
          </AlertDialog.Description>
          <div className="mt-6 flex justify-end gap-3">
            <AlertDialog.Cancel className={cn(
              'inline-flex h-9 items-center rounded-md px-4 text-sm font-medium',
              'bg-[var(--bg-overlay)] text-[var(--text-secondary)] border border-[var(--border-default)]',
              'hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] transition-colors',
              'focus-ring'
            )}>
              {cancelLabel}
            </AlertDialog.Cancel>
            <AlertDialog.Action
              onClick={onConfirm}
              className={cn(
                'inline-flex h-9 items-center rounded-md px-4 text-sm font-medium transition-colors focus-ring',
                variant === 'destructive'
                  ? 'bg-[var(--destructive)] text-white hover:bg-red-600'
                  : 'bg-[var(--accent-primary)] text-white hover:bg-[var(--accent-hover)]'
              )}
            >
              {confirmLabel}
            </AlertDialog.Action>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
