import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { validateApiKey } from '@/lib/api/auth';

export async function GET(req: Request) {
  try {
    const workspaceId = await validateApiKey(req);
    if (!workspaceId) {
      return NextResponse.json({ error: 'Unauthorized: Invalid API Token' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const limit = Math.min(Number(searchParams.get('limit') || '50'), 100);
    const offset = Number(searchParams.get('offset') || '0');

    const traces = await prisma.trace.findMany({
      where: { workspaceId },
      orderBy: { createdAt: 'desc' },
      take: limit,
      skip: offset,
    });

    return NextResponse.json(traces);
  } catch (error) {
    console.error('[api:v1:traces] GET error:', error);
    const message = error instanceof Error ? error.message : 'Internal Server Error';
    return NextResponse.json(
      { error: message },
      { status: 500 }
    );
  }
}
