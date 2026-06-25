/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { auth } from '@/lib/auth';
import { createHash, randomBytes } from 'crypto';

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export async function GET(req: Request) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const workspaceId = searchParams.get('workspaceId');

    if (!workspaceId) {
      return NextResponse.json(
        { error: 'Missing required parameter: workspaceId' },
        { status: 400 }
      );
    }

    // Verify workspace membership
    const membership = await prisma.workspaceMember.findFirst({
      where: { workspaceId, userId: session.user.id },
    });

    if (!membership) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const tokens = await prisma.workspaceToken.findMany({
      where: {
        workspaceId,
        revokedAt: null,
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json(tokens);
  } catch (error: any) {
    console.error('Error fetching API tokens:', error);
    return NextResponse.json(
      { error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { name, expiryDays, workspaceId } = await req.json();

    if (!name || !workspaceId) {
      return NextResponse.json(
        { error: 'Missing required parameters: name, workspaceId' },
        { status: 400 }
      );
    }

    // Verify workspace owner/editor
    const membership = await prisma.workspaceMember.findFirst({
      where: {
        workspaceId,
        userId: session.user.id,
        role: { in: ['OWNER', 'EDITOR'] },
      },
    });

    if (!membership) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // 1. Generate secure raw API token
    // Example: forge_tk_27fa3d62...
    const rawKey = randomBytes(24).toString('hex');
    const rawToken = `forge_tk_${rawKey}`;
    
    // 2. Hash raw token with SHA-256 for DB lookup
    const tokenHash = hashToken(rawToken);
    const tokenPrefix = rawToken.substring(0, 12); // e.g. "forge_tk_27fa"

    const expiresAt = expiryDays
      ? new Date(Date.now() + 1000 * 60 * 60 * 24 * Number(expiryDays))
      : null;

    // 3. Save the prefix and hash to DB
    const tokenRecord = await prisma.workspaceToken.create({
      data: {
        workspaceId,
        name,
        tokenHash,
        tokenPrefix,
        expiresAt,
      },
    });

    // 4. Return raw token ONLY ONCE to client
    return NextResponse.json(
      {
        id: tokenRecord.id,
        name: tokenRecord.name,
        tokenPrefix: tokenRecord.tokenPrefix,
        rawToken, // This is the secret raw key shown only once
        expiresAt: tokenRecord.expiresAt,
        createdAt: tokenRecord.createdAt,
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error('Error creating API token:', error);
    return NextResponse.json(
      { error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const tokenId = searchParams.get('tokenId');
    const workspaceId = searchParams.get('workspaceId');

    if (!tokenId || !workspaceId) {
      return NextResponse.json(
        { error: 'Missing required parameters: tokenId, workspaceId' },
        { status: 400 }
      );
    }

    // Verify workspace owner/editor
    const membership = await prisma.workspaceMember.findFirst({
      where: {
        workspaceId,
        userId: session.user.id,
        role: { in: ['OWNER', 'EDITOR'] },
      },
    });

    if (!membership) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Soft revoke by updating revokedAt date
    await prisma.workspaceToken.update({
      where: { id: tokenId },
      data: { revokedAt: new Date() },
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Error revoking API token:', error);
    return NextResponse.json(
      { error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}
