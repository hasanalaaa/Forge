import { prisma } from '@/lib/prisma';
import { auth } from '@/lib/auth';
import { redirect, notFound } from 'next/navigation';
import { PromptDetailView } from '@/components/prompts/PromptDetailView';

export const metadata = {
  title: 'Prompt Version Control',
  description: 'Inspect prompt templates and compare version revisions side-by-side.',
};

interface PromptDetailPageProps {
  params: Promise<{
    promptId: string;
  }>;
}

export default async function PromptDetailPage({ params }: PromptDetailPageProps) {
  const session = await auth();
  if (!session?.user) {
    redirect('/login');
  }

  const { promptId } = await params;

  // Retrieve the prompt along with all its version histories, sorted by version number desc
  const prompt = await prisma.prompt.findUnique({
    where: { id: promptId },
    include: {
      versions: {
        orderBy: { version: 'desc' },
      },
    },
  });

  if (!prompt) {
    notFound();
  }

  return (
    <div className="h-[calc(100vh-var(--topnav-height)-3rem)] flex flex-col min-h-0 space-y-4">
      {/* Interactive Detail & Monaco Diff View */}
      <PromptDetailView prompt={prompt} />
    </div>
  );
}
