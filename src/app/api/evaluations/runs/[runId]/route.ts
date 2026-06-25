/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { auth } from '@/lib/auth';

interface RouteParams {
  params: Promise<{
    runId: string;
  }>;
}

export async function GET(req: Request, { params }: RouteParams) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { runId } = await params;

    const run = await prisma.evalRun.findUnique({
      where: { id: runId },
      include: {
        suite: true,
        results: {
          orderBy: { createdAt: 'asc' },
          include: {
            trace: {
              select: {
                id: true,
                latencyMs: true,
                estimatedCost: true,
                totalTokens: true,
              },
            },
          },
        },
      },
    });

    if (!run) {
      return NextResponse.json({ error: 'Evaluation run not found' }, { status: 404 });
    }

    // Validate membership permissions
    const membership = await prisma.workspaceMember.findFirst({
      where: {
        workspaceId: run.suite.workspaceId,
        userId: session.user.id,
      },
    });

    if (!membership) {
      return NextResponse.json({ error: 'Forbidden: You do not have access to this workspace' }, { status: 403 });
    }

    return NextResponse.json(run);
  } catch (error: any) {
    console.error('[api:evaluations:run:status] GET error:', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}
