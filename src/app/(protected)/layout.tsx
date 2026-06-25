import { Sidebar } from '@/components/layout/Sidebar';
import { TopNav } from '@/components/layout/TopNav';
import { CommandPalette } from '@/components/layout/CommandPalette';
import { RouteTransition } from '@/components/layout/RouteTransition';

interface ProtectedLayoutProps {
  children: React.ReactNode;
}

export default function ProtectedLayout({ children }: ProtectedLayoutProps) {
  return (
    <div className="min-h-dvh bg-[var(--bg-base)] text-[var(--text-primary)]">
      {/* Sidebar navigation */}
      <Sidebar />
      
      {/* Main Content Area */}
      <div className="pl-60 flex flex-col min-h-dvh">
        {/* Top bar navigation */}
        <TopNav />
        
        {/* Page contents */}
        <main className="flex-1 p-6 pt-20 overflow-y-auto">
          <RouteTransition>
            {children}
          </RouteTransition>
        </main>
      </div>

      {/* Command Palette triggerable from any protected page */}
      <CommandPalette />
    </div>
  );
}
