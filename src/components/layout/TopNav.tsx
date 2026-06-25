'use client';

import { usePathname } from 'next/navigation';
import { Search, User, LogOut, Settings, CreditCard, ChevronDown } from 'lucide-react';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { useSession, signOut } from 'next-auth/react';
import { NotificationBell } from '../shared/NotificationBell';
import { ThemeToggle } from '../shared/ThemeToggle';
import { cn } from '@/lib/utils';

export function TopNav() {
  const pathname = usePathname();
  const { data: session } = useSession();

  // Generate breadcrumbs from pathname
  const pathSegments = pathname.split('/').filter(Boolean);
  const breadcrumbs = pathSegments.map((segment, index) => {
    const label = segment
      .split('-')
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
    const href = '/' + pathSegments.slice(0, index + 1).join('/');
    return { label, href, isLast: index === pathSegments.length - 1 };
  });

  const handleSignOut = () => {
    signOut({ callbackUrl: '/login' });
  };

  return (
    <header className="fixed top-0 right-0 z-30 flex h-14 w-[calc(100%-240px)] items-center justify-between border-b border-[var(--border-default)] bg-[var(--bg-surface)] px-6 backdrop-blur-md bg-opacity-80">
      {/* Breadcrumbs */}
      <nav aria-label="Breadcrumb" className="flex items-center space-x-1.5 text-sm font-medium">
        <span className="text-[var(--text-tertiary)] hover:text-[var(--text-secondary)] transition-colors cursor-pointer select-none">
          Forge
        </span>
        {breadcrumbs.length > 0 && (
          <span className="text-[var(--text-tertiary)] select-none">/</span>
        )}
        {breadcrumbs.map((crumb) => (
          <div key={crumb.href} className="flex items-center space-x-1.5">
            <span
              className={cn(
                'select-none transition-colors',
                crumb.isLast
                  ? 'text-[var(--text-primary)] font-semibold'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer'
              )}
            >
              {crumb.label}
            </span>
            {!crumb.isLast && (
              <span className="text-[var(--text-tertiary)] select-none">/</span>
            )}
          </div>
        ))}
      </nav>

      {/* Action Items */}
      <div className="flex items-center gap-4">
        {/* Search Trigger */}
        <button
          className={cn(
            'flex h-9 items-center gap-2 rounded-lg border border-[var(--border-default)] bg-[var(--bg-overlay)] px-3 text-xs text-[var(--text-tertiary)] hover:text-[var(--text-secondary)] transition-colors focus-ring',
            'w-40 justify-between'
          )}
          aria-label="Open search command palette"
          onClick={() => {
            // Trigger ⌘K palette by dispatching keydown
            const event = new KeyboardEvent('keydown', { key: 'k', metaKey: true });
            document.dispatchEvent(event);
          }}
        >
          <span className="flex items-center gap-1.5">
            <Search className="h-3.5 w-3.5" />
            Search...
          </span>
          <kbd className="pointer-events-none inline-flex h-5 select-none items-center gap-0.5 rounded border border-[var(--border-strong)] bg-[var(--bg-surface)] px-1.5 font-mono text-[10px] font-bold text-[var(--text-tertiary)] opacity-100">
            <span>⌘</span>K
          </kbd>
        </button>

        {/* Theme Toggle & Notifications */}
        <ThemeToggle />
        <NotificationBell />

        {/* User Dropdown */}
        <DropdownMenu.Root>
          <DropdownMenu.Trigger asChild>
            <button
              className={cn(
                'flex items-center gap-2 rounded-full p-0.5 transition-colors focus-ring outline-none'
              )}
              aria-label="User menu"
            >
              {session?.user?.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={session.user.image}
                  alt={session.user.name ?? 'Avatar'}
                  className="h-8 w-8 rounded-full object-cover border border-[var(--border-default)]"
                />
              ) : (
                <div className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border-default)] bg-[var(--bg-overlay)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-all">
                  <User className="h-4 w-4" />
                </div>
              )}
              <ChevronDown className="h-3 w-3 text-[var(--text-tertiary)] hover:text-[var(--text-secondary)]" />
            </button>
          </DropdownMenu.Trigger>

          <DropdownMenu.Portal>
            <DropdownMenu.Content
              align="end"
              sideOffset={8}
              className={cn(
                'z-50 w-56 overflow-hidden rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-1.5 shadow-modal animate-scale-in'
              )}
            >
              {session?.user && (
                <>
                  <div className="px-2.5 py-2 flex flex-col min-w-0">
                    <span className="truncate text-sm font-semibold text-[var(--text-primary)]">
                      {session.user.name}
                    </span>
                    <span className="truncate text-xs text-[var(--text-tertiary)]">
                      {session.user.email}
                    </span>
                  </div>
                  <DropdownMenu.Separator className="my-1 h-px bg-[var(--border-subtle)]" />
                </>
              )}

              <DropdownMenu.Item
                className={cn(
                  'group flex cursor-pointer select-none items-center gap-2 rounded-lg px-2.5 py-2 text-sm text-[var(--text-secondary)] outline-none transition-colors hover:bg-[var(--bg-overlay)] hover:text-[var(--text-primary)]'
                )}
              >
                <User className="h-4 w-4 text-[var(--text-tertiary)] group-hover:text-[var(--text-primary)]" />
                <span>My Profile</span>
              </DropdownMenu.Item>

              <DropdownMenu.Item
                className={cn(
                  'group flex cursor-pointer select-none items-center gap-2 rounded-lg px-2.5 py-2 text-sm text-[var(--text-secondary)] outline-none transition-colors hover:bg-[var(--bg-overlay)] hover:text-[var(--text-primary)]'
                )}
              >
                <Settings className="h-4 w-4 text-[var(--text-tertiary)] group-hover:text-[var(--text-primary)]" />
                <span>Account Settings</span>
              </DropdownMenu.Item>

              <DropdownMenu.Item
                className={cn(
                  'group flex cursor-pointer select-none items-center gap-2 rounded-lg px-2.5 py-2 text-sm text-[var(--text-secondary)] outline-none transition-colors hover:bg-[var(--bg-overlay)] hover:text-[var(--text-primary)]'
                )}
              >
                <CreditCard className="h-4 w-4 text-[var(--text-tertiary)] group-hover:text-[var(--text-primary)]" />
                <span>Billing & Usage</span>
              </DropdownMenu.Item>

              <DropdownMenu.Separator className="my-1 h-px bg-[var(--border-subtle)]" />

              <DropdownMenu.Item
                onClick={handleSignOut}
                className={cn(
                  'group flex cursor-pointer select-none items-center gap-2 rounded-lg px-2.5 py-2 text-sm text-[var(--destructive)] outline-none transition-colors hover:bg-[var(--destructive-subtle)] hover:text-white'
                )}
              >
                <LogOut className="h-4 w-4 group-hover:text-white" />
                <span>Sign Out</span>
              </DropdownMenu.Item>
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        </DropdownMenu.Root>
      </div>
    </header>
  );
}
