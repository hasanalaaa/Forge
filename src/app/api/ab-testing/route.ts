/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { auth } from '@/lib/auth';
import { enqueueABTest } from '@/lib/eval/orchestrator';
import { LLMProviderEnum } from '@prisma/client';

export async function POST(req: Request) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { name, description, versionAId, versionBId, datasetRows, model, provider, workspaceId } = await req.json();

    if (!name || !versionAId || !versionBId || !datasetRows || !model || !provider || !workspaceId) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // Verify member permissions
    const membership = await prisma.workspaceMember.findFirst({
      where: {
        workspaceId,
        userId: session.user.id,
      },
    });

    if (!membership) {
      return NextResponse.json({ error: 'Forbidden: You do not have access to this workspace' }, { status: 403 });
    }

    const abTest = await prisma.aBTest.create({
      data: {
        workspaceId,
        name,
        description: description || null,
        versionAId,
        versionBId,
        datasetRows,
        status: 'PENDING',
      },
    });

    // Enqueue job in worker queue
    await enqueueABTest({
      abTestId: abTest.id,
      model,
      provider: provider as LLMProviderEnum,
    });

    return NextResponse.json(abTest, { status: 201 });
  } catch (error: any) {
    console.error('[api:ab-testing] POST error:', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}
