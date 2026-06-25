import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { validateApiKey } from '@/lib/api/auth';

export async function GET(req: Request) {
  try {
    const workspaceId = await validateApiKey(req);
    if (!workspaceId) {
      return NextResponse.json({ error: 'Unauthorized: Invalid API Token' }, { status: 401 });
    }

    const prompts = await prisma.prompt.findMany({
      where: { workspaceId },
      orderBy: { updatedAt: 'desc' },
      include: {
        versions: {
          orderBy: { version: 'desc' },
          take: 1,
        },
      },
    });

    return NextResponse.json(prompts);
  } catch (error) {
    console.error('[api:v1:prompts] GET error:', error);
    const message = error instanceof Error ? error.message : 'Internal Server Error';
    return NextResponse.json(
      { error: message },
      { status: 500 }
    );
  }
}
