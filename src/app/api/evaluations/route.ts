/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { auth } from '@/lib/auth';

export async function POST(req: Request) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { name, description, datasetRows, judges, workspaceId } = await req.json();

    if (!name || !workspaceId) {
      return NextResponse.json({ error: 'Missing required fields: name, workspaceId' }, { status: 400 });
    }

    // Double check membership of the user in this workspace
    const membership = await prisma.workspaceMember.findFirst({
      where: {
        workspaceId,
        userId: session.user.id,
      },
    });

    if (!membership) {
      return NextResponse.json({ error: 'Forbidden: You are not a member of this workspace' }, { status: 403 });
    }

    const suite = await prisma.evalSuite.create({
      data: {
        workspaceId,
        name,
        description: description || null,
        datasetRows: datasetRows || [],
        judges: judges || [],
      },
    });

    return NextResponse.json(suite, { status: 201 });
  } catch (error: any) {
    console.error('[api:evaluations] POST error:', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}
