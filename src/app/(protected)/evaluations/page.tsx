/* eslint-disable @typescript-eslint/no-explicit-any */
import { prisma } from '@/lib/prisma';
import { auth } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { EvaluationsView } from '@/components/evaluations/EvaluationsView';

export const metadata = {
  title: 'Evaluations & Benchmarks',
  description: 'Programmatically evaluate prompt template versions with custom judges and metrics dashboards.',
};

export default async function EvaluationsPage() {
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

  // Fetch all evaluation suites in this workspace, including past runs
  const suites = await prisma.evalSuite.findMany({
    where: { workspaceId: workspace.id },
    orderBy: { createdAt: 'desc' },
    include: {
      runs: {
        orderBy: { createdAt: 'desc' },
        include: {
          promptVersion: {
            select: {
              id: true,
              version: true,
              systemPrompt: true,
              userPrompt: true,
              promptId: true,
              prompt: {
                select: { name: true },
              },
            },
          },
        },
      },
    },
  });

  // Fetch prompts to allow launching runs
  const prompts = await prisma.prompt.findMany({
    where: { workspaceId: workspace.id },
    include: {
      versions: {
        orderBy: { version: 'desc' },
      },
    },
  });

  return (
    <EvaluationsView
      initialSuites={suites as any}
      prompts={prompts as any}
      workspaceId={workspace.id}
    />
  );
}
