/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { auth } from '@/lib/auth';

interface RouteParams {
  params: Promise<{
    testId: string;
  }>;
}

export async function GET(req: Request, { params }: RouteParams) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { testId } = await params;

    const abTest = await prisma.aBTest.findUnique({
      where: { id: testId },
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

    if (!abTest) {
      return NextResponse.json({ error: 'A/B Test not found' }, { status: 404 });
    }

    // Verify workspace access
    const membership = await prisma.workspaceMember.findFirst({
      where: {
        workspaceId: abTest.workspaceId,
        userId: session.user.id,
      },
    });

    if (!membership) {
      return NextResponse.json({ error: 'Forbidden: You do not have access to this workspace' }, { status: 403 });
    }

    return NextResponse.json(abTest);
  } catch (error: any) {
    console.error('[api:ab-testing:status] GET error:', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}
