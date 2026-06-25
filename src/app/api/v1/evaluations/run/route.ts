/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { validateApiKey } from '@/lib/api/auth';
import { enqueueEvaluation } from '@/lib/eval/orchestrator';
import { LLMProviderEnum } from '@prisma/client';

export async function POST(req: Request) {
  try {
    const workspaceId = await validateApiKey(req);
    if (!workspaceId) {
      return NextResponse.json({ error: 'Unauthorized: Invalid API Token' }, { status: 401 });
    }

    const { suiteId, promptVersionId, model, provider } = await req.json();

    if (!suiteId || !promptVersionId || !model || !provider) {
      return NextResponse.json(
        { error: 'Missing required parameters: suiteId, promptVersionId, model, provider' },
        { status: 400 }
      );
    }

    // 1. Retrieve and verify the Evaluation Suite belongs to workspace
    const suite = await prisma.evalSuite.findUnique({
      where: { id: suiteId },
    });

    if (!suite || suite.workspaceId !== workspaceId) {
      return NextResponse.json({ error: 'Evaluation suite not found or access denied' }, { status: 404 });
    }

    // 2. Retrieve and verify the Prompt Version belongs to prompt in this workspace
    const version = await prisma.promptVersion.findUnique({
      where: { id: promptVersionId },
      include: { prompt: true },
    });

    if (!version || version.prompt.workspaceId !== workspaceId) {
      return NextResponse.json({ error: 'Prompt version not found or access denied' }, { status: 404 });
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

    // 5. Enqueue background evaluation job
    await enqueueEvaluation({
      runId: run.id,
      model,
      provider: provider as LLMProviderEnum,
    });

    return NextResponse.json(run, { status: 201 });
  } catch (error: any) {
    console.error('[api:v1:evaluations:run] POST error:', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}
