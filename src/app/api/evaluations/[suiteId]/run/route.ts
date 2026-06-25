/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { auth } from '@/lib/auth';
import { enqueueEvaluation } from '@/lib/eval/orchestrator';
import { LLMProviderEnum } from '@prisma/client';

interface RouteParams {
  params: Promise<{
    suiteId: string;
  }>;
}

export async function POST(req: Request, { params }: RouteParams) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { suiteId } = await params;
    const { promptVersionId, model, provider } = await req.json();

    if (!promptVersionId || !model || !provider) {
      return NextResponse.json({ error: 'Missing required parameters: promptVersionId, model, provider' }, { status: 400 });
    }

    // 1. Retrieve the Evaluation Suite
    const suite = await prisma.evalSuite.findUnique({
      where: { id: suiteId },
    });

    if (!suite) {
      return NextResponse.json({ error: 'Evaluation suite not found' }, { status: 404 });
    }

    // 2. Validate member permissions for this workspace
    const membership = await prisma.workspaceMember.findFirst({
      where: {
        workspaceId: suite.workspaceId,
        userId: session.user.id,
      },
    });

    if (!membership) {
      return NextResponse.json({ error: 'Forbidden: You do not have access to this workspace' }, { status: 403 });
    }

    // 3. Retrieve dataset length
    const dataset = (suite.datasetRows || []) as any[];
    const totalCases = dataset.length;

    // 4. Create the EvalRun in PENDING state
    const run = await prisma.evalRun.create({
      data: {
        suiteId,
        promptVersionId,
        status: 'PENDING',
        totalCases,
        progress: 0,
        passedCases: 0,
        failedCases: 0,
      },
    });

    // 5. Enqueue the background evaluation job
    await enqueueEvaluation({
      runId: run.id,
      model,
      provider: provider as LLMProviderEnum,
    });

    return NextResponse.json(run, { status: 201 });
  } catch (error: any) {
    console.error('[api:evaluations:run] POST error:', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}
