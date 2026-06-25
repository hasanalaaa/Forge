'use client';

import { useState, useEffect, useCallback } from 'react';
import { Bell, Check, Info, AlertTriangle, UserPlus, Sparkles, RefreshCw } from 'lucide-react';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { useWorkspaceStore } from '@/stores/workspaceStore';
import { cn } from '@/lib/utils';

interface Notification {
  id: string;
  userId: string;
  workspaceId: string | null;
  type: 'EVAL_COMPLETE' | 'EVAL_FAILED' | 'BUDGET_ALERT' | 'WORKSPACE_INVITE' | 'PROMPT_SHARED';
  title: string;
  message: string;
  isRead: boolean;
  metadata?: unknown;
  createdAt: string;
}

export function NotificationBell() {
  const { activeWorkspace } = useWorkspaceStore();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);

  const fetchNotifications = useCallback(async () => {
    if (!activeWorkspace?.id) return;
    try {
      const res = await fetch(`/api/notifications?workspaceId=${activeWorkspace.id}`);
      if (res.ok) {
        const data = await res.json();
        setNotifications(data);
      }
    } catch (err) {
      console.error('Failed to fetch notifications:', err);
    }
  }, [activeWorkspace?.id]);

  // Initial fetch and polling setup
  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 10000); // Poll every 10s
    return () => clearInterval(interval);
  }, [fetchNotifications]);

  const markAsRead = async (id: string) => {
    try {
      const res = await fetch('/api/notifications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notificationId: id }),
      });
      if (res.ok) {
        setNotifications((prev) =>
          prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
        );
      }
    } catch (err) {
      console.error('Failed to mark notification as read:', err);
    }
  };

  const markAllAsRead = async () => {
    if (!activeWorkspace?.id) return;
    setIsLoading(true);
    try {
      const res = await fetch('/api/notifications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ markAllRead: true, workspaceId: activeWorkspace.id }),
      });
      if (res.ok) {
        setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      }
    } catch (err) {
      console.error('Failed to mark all as read:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const hasUnread = notifications.some((n) => !n.isRead);

  const getNotificationIcon = (type: Notification['type']) => {
    switch (type) {
      case 'EVAL_COMPLETE':
        return <Sparkles className="h-4 w-4 text-[var(--accent-tertiary)]" />;
      case 'EVAL_FAILED':
        return <AlertTriangle className="h-4 w-4 text-[var(--destructive)]" />;
      case 'BUDGET_ALERT':
        return <AlertTriangle className="h-4 w-4 text-[var(--warning)]" />;
      case 'WORKSPACE_INVITE':
        return <UserPlus className="h-4 w-4 text-[var(--accent-secondary)]" />;
      default:
        return <Info className="h-4 w-4 text-[var(--text-secondary)]" />;
    }
  };

  return (
    <DropdownMenu.Root open={isOpen} onOpenChange={setIsOpen}>
      <DropdownMenu.Trigger asChild>
        <button
          className={cn(
            'relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-default)] bg-[var(--bg-overlay)]',
            'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)]',
            'transition-all duration-150 focus-ring outline-none'
          )}
          aria-label="Notifications"
        >
          <Bell className="h-4.5 w-4.5" />
          {hasUnread && (
            <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[var(--destructive)] ring-2 ring-[var(--bg-surface)] animate-pulse" />
          )}
        </button>
      </DropdownMenu.Trigger>

      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={8}
          className={cn(
            'z-50 w-80 overflow-hidden rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-0 shadow-modal animate-scale-in'
          )}
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-4 py-3 bg-[var(--bg-overlay)]">
            <span className="text-sm font-semibold text-[var(--text-primary)]">Notifications</span>
            {hasUnread && (
              <button
                onClick={markAllAsRead}
                disabled={isLoading}
                className="text-xs font-medium text-[var(--accent-primary)] hover:underline disabled:opacity-50 flex items-center gap-1 cursor-pointer"
              >
                {isLoading ? (
                  <RefreshCw className="h-3 w-3 animate-spin" />
                ) : (
                  <Check className="h-3.5 w-3.5" />
                )}
                Mark all read
              </button>
            )}
          </div>

          {/* List */}
          <div className="max-h-[320px] overflow-y-auto divide-y divide-[var(--border-subtle)]">
            {notifications.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-center px-4">
                <Bell className="h-8 w-8 text-[var(--text-tertiary)] mb-2 opacity-50" />
                <span className="text-xs font-medium text-[var(--text-secondary)]">All caught up!</span>
                <span className="text-[10px] text-[var(--text-tertiary)] mt-1">No alerts or notifications in this workspace.</span>
              </div>
            ) : (
              notifications.map((n) => (
                <div
                  key={n.id}
                  onClick={() => !n.isRead && markAsRead(n.id)}
                  className={cn(
                    'flex gap-3 px-4 py-3 transition-colors text-left relative',
                    n.isRead
                      ? 'bg-transparent hover:bg-[var(--bg-overlay)]'
                      : 'bg-[var(--info-subtle)] hover:bg-[var(--bg-overlay)] cursor-pointer'
                  )}
                >
                  <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[var(--border-default)] bg-[var(--bg-overlay)]">
                    {getNotificationIcon(n.type)}
                  </div>
                  <div className="flex flex-col min-w-0 flex-1">
                    <span className="text-xs font-semibold text-[var(--text-primary)] leading-normal truncate">
                      {n.title}
                    </span>
                    <span className="text-[11px] text-[var(--text-secondary)] leading-relaxed mt-0.5 whitespace-pre-line">
                      {n.message}
                    </span>
                    <span className="text-[9px] text-[var(--text-tertiary)] mt-1">
                      {new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  {!n.isRead && (
                    <span className="absolute right-3.5 top-3.5 h-1.5 w-1.5 rounded-full bg-[var(--accent-primary)]" />
                  )}
                </div>
              ))
            )}
          </div>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
