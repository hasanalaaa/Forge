import { prisma } from '@/lib/prisma';
import { auth } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { TracesTableView } from '@/components/traces/TracesTableView';

export const metadata = {
  title: 'Execution Traces',
  description: 'Inspect execution parameters, token cost logs, and latency distributions.',
};

export default async function TracesPage() {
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

  // Fetch all traces in this workspace, ordered by most recent
  const traces = await prisma.trace.findMany({
    where: { workspaceId: workspace.id },
    orderBy: { createdAt: 'desc' },
    include: {
      prompt: {
        select: { name: true },
      },
    },
  });

  return (
    <div className="space-y-6">
      {/* Title block */}
      <div className="flex flex-col gap-1 select-none">
        <h1 className="text-3xl font-bold tracking-tight text-[var(--text-primary)]">
          Traces Log
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Real-time observer log tracking LLM parameters, token metrics, cost approximations, and response status.
          Click on any trace to inspect full payloads and request spans.
        </p>
      </div>

      {/* Interactive Table with Filters */}
      <TracesTableView initialTraces={traces} />
    </div>
  );
}
