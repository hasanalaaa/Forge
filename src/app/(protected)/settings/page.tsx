import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { redirect } from 'next/navigation';
import { SettingsView } from '@/components/settings/SettingsView';

export const metadata = {
  title: 'Workspace Settings',
  description: 'Manage workspace details, budgets, profiles, and integration credentials.',
};

export default async function SettingsPage() {
  const session = await auth();
  if (!session?.user) {
    redirect('/login');
  }

  // Get user's active workspace membership
  const userMembership = await prisma.workspaceMember.findFirst({
    where: { userId: session.user.id },
    include: { workspace: true },
  });

  const workspace = userMembership?.workspace;
  if (!workspace) {
    return (
      <div className="flex h-96 items-center justify-center text-sm text-[var(--text-secondary)] italic">
        No active workspace found. Register or join a workspace.
      </div>
    );
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
  });

  return (
    <SettingsView
      initialWorkspace={{
        id: workspace.id,
        name: workspace.name,
        slug: workspace.slug,
        monthlyBudget: workspace.monthlyBudget || 0,
      }}
      initialUser={{
        name: user?.name || '',
        email: user?.email || '',
      }}
    />
  );
}
