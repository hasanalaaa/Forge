/* eslint-disable @typescript-eslint/no-explicit-any */
import { prisma } from '@/lib/prisma';
import { auth } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { ABTestingView } from '@/components/ab-testing/ABTestingView';

export const metadata = {
  title: 'A/B Variant Testing',
  description: 'Deploy side-by-side prompt comparisons and evaluate output metrics.',
};

export default async function ABTestingPage() {
  const session = await auth();
  if (!session?.user) {
    redirect('/login');
  }

  // Get user's default workspace
  const userMembership = await prisma.workspaceMember.findFirst({
    where: { userId: session.user.id },
    include: { workspace: true },
  });

  const workspace = userMembership?.workspace;
  if (!workspace) {
    return (
      <div className="flex h-96 items-center justify-center text-sm text-[var(--text-secondary)]">
        No active workspace found. Please register or join a workspace.
      </div>
    );
  }

  // Fetch all A/B testing compare variant logs
  const abTests = await prisma.aBTest.findMany({
    where: { workspaceId: workspace.id },
    orderBy: { createdAt: 'desc' },
    include: {
      versionA: {
        select: {
          version: true,
          prompt: { select: { name: true } },
        },
      },
      versionB: {
        select: {
          version: true,
          prompt: { select: { name: true } },
        },
      },
    },
  });

  // Fetch prompts to configure comparisons
  const prompts = await prisma.prompt.findMany({
    where: { workspaceId: workspace.id },
    include: {
      versions: {
        orderBy: { version: 'desc' },
      },
    },
  });

  return (
    <ABTestingView
      prompts={prompts as any}
      workspaceId={workspace.id}
      initialTests={abTests as any}
    />
  );
}
