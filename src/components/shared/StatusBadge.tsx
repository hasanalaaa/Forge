import { cn } from '@/lib/utils';

type Status = 'success' | 'error' | 'running' | 'pending' | 'warning' | 'info';

interface StatusBadgeProps {
  status: Status;
  label?: string;
  className?: string;
  showDot?: boolean;
}

const statusConfig: Record<Status, { bg: string; text: string; dot: string }> = {
  success: { bg: 'bg-[var(--success-subtle)]', text: 'text-[var(--accent-tertiary)]', dot: 'bg-[var(--accent-tertiary)]' },
  error: { bg: 'bg-[var(--destructive-subtle)]', text: 'text-[var(--destructive)]', dot: 'bg-[var(--destructive)]' },
  running: { bg: 'bg-[var(--info-subtle)]', text: 'text-[var(--accent-secondary)]', dot: 'bg-[var(--accent-secondary)] animate-pulse' },
  pending: { bg: 'bg-[var(--bg-overlay)]', text: 'text-[var(--text-tertiary)]', dot: 'bg-[var(--text-tertiary)]' },
  warning: { bg: 'bg-[var(--warning-subtle)]', text: 'text-[var(--warning)]', dot: 'bg-[var(--warning)]' },
  info: { bg: 'bg-[var(--info-subtle)]', text: 'text-[var(--info)]', dot: 'bg-[var(--info)]' },
};

const statusLabels: Record<Status, string> = {
  success: 'Success',
  error: 'Error',
  running: 'Running',
  pending: 'Pending',
  warning: 'Warning',
  info: 'Info',
};

export function StatusBadge({ status, label, className, showDot = true }: StatusBadgeProps) {
  const config = statusConfig[status];
  const displayLabel = label ?? statusLabels[status];

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium tracking-wide',
        config.bg,
        config.text,
        className
      )}
    >
      {showDot && (
        <span className={cn('h-1.5 w-1.5 rounded-full', config.dot)} />
      )}
      {displayLabel}
    </span>
  );
}
