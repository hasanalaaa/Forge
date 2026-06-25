import Link from 'next/link';
import { FileText, Tag, Calendar, ChevronRight } from 'lucide-react';
import { prisma } from '@/lib/prisma';
import { auth } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { PromptCreationDialog } from '@/components/prompts/PromptCreationDialog';

export const metadata = {
  title: 'Prompts Library',
  description: 'Manage prompt versions and deploy templates.',
};

export default async function PromptsPage() {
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

  // Fetch all prompts in this workspace, including the count of versions
  const prompts = await prisma.prompt.findMany({
    where: { workspaceId: workspace.id },
    orderBy: { updatedAt: 'desc' },
    include: {
      _count: {
        select: { versions: true },
      },
    },
  });

  return (
    <div className="space-y-6">
      {/* Title Header */}
      <div className="flex items-center justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-3xl font-bold tracking-tight text-[var(--text-primary)]">
            Prompts Library
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Create, version, and manage your LLM prompt templates inside <strong>{workspace.name}</strong>.
          </p>
        </div>

        {/* Create Prompt Action Trigger */}
        <PromptCreationDialog workspaceId={workspace.id} />
      </div>

      {prompts.length === 0 ? (
        <div className="h-80 flex flex-col items-center justify-center border border-dashed border-[var(--border-default)] rounded-2xl bg-[var(--bg-surface)] text-center p-8 select-none">
          <FileText className="h-10 w-10 text-[var(--text-tertiary)] animate-pulse mb-3" />
          <h3 className="text-base font-semibold text-[var(--text-secondary)]">No Prompts Yet</h3>
          <p className="text-xs text-[var(--text-tertiary)] mt-1 max-w-sm">
            Create your first prompt template to start running comparisons in the playground or execute offline test runs.
          </p>
        </div>
      ) : (
        /* Grid of Prompts */
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {prompts.map((prompt) => (
            <Link
              key={prompt.id}
              href={`/prompts/${prompt.id}`}
              className="group block outline-none rounded-xl focus-ring"
            >
              <Card className="h-full bg-[var(--bg-surface)] border-[var(--border-default)] hover:border-[var(--border-strong)] transition-all duration-150 relative overflow-hidden">
                {/* Top glow indicator */}
                <div className="absolute top-0 left-0 right-0 h-0.5 bg-gradient-to-r from-[var(--accent-primary)] to-[var(--accent-secondary)] opacity-0 group-hover:opacity-100 transition-opacity" />
                
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between gap-4">
                    <CardTitle className="text-sm font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent-electric)] transition-colors line-clamp-1">
                      {prompt.name}
                    </CardTitle>
                    <span className="shrink-0 text-3xs font-bold uppercase tracking-wider text-[var(--text-tertiary)] bg-[var(--bg-overlay)] border border-[var(--border-subtle)] px-2 py-0.5 rounded">
                      V{prompt._count.versions}
                    </span>
                  </div>
                  <CardDescription className="text-xs text-[var(--text-secondary)] line-clamp-2 h-8 mt-1">
                    {prompt.description || 'No description provided.'}
                  </CardDescription>
                </CardHeader>
                
                <CardContent className="pt-2 flex flex-col gap-3 justify-end h-fit border-t border-[var(--border-subtle)] mt-2">
                  {/* Tag List */}
                  <div className="flex flex-wrap gap-1">
                    {prompt.tags.length > 0 ? (
                      prompt.tags.map((tag) => (
                        <span
                          key={tag}
                          className="inline-flex items-center gap-1 rounded bg-[var(--bg-overlay)] border border-[var(--border-subtle)] px-1.5 py-0.5 text-3xs font-semibold text-[var(--text-secondary)]"
                        >
                          <Tag className="h-2.5 w-2.5 text-[var(--text-tertiary)]" />
                          {tag}
                        </span>
                      ))
                    ) : (
                      <span className="text-3xs text-[var(--text-tertiary)] italic">No tags</span>
                    )}
                  </div>

                  {/* Metadata line */}
                  <div className="flex items-center justify-between text-3xs text-[var(--text-tertiary)] font-bold">
                    <span className="flex items-center gap-1">
                      <Calendar className="h-3 w-3" />
                      Updated {new Date(prompt.updatedAt).toLocaleDateString()}
                    </span>
                    <span className="flex items-center gap-0.5 text-[var(--accent-electric)] opacity-0 group-hover:opacity-100 transition-opacity">
                      Open <ChevronRight className="h-3 w-3" />
                    </span>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
