/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { auth } from '@/lib/auth';
import { WebhookEvent } from '@prisma/client';
import { randomBytes } from 'crypto';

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

    // Verify workspace member
    const membership = await prisma.workspaceMember.findFirst({
      where: { workspaceId, userId: session.user.id },
    });

    if (!membership) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // 1. Fetch webhooks
    const webhooks = await prisma.webhook.findMany({
      where: { workspaceId },
      orderBy: { createdAt: 'desc' },
    });

    // 2. Fetch recent deliveries (last 50 logs)
    const deliveries = await prisma.webhookDelivery.findMany({
      where: {
        webhook: {
          workspaceId,
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
      include: {
        webhook: {
          select: {
            url: true,
          },
        },
      },
    });

    return NextResponse.json({ webhooks, deliveries });
  } catch (error: any) {
    console.error('Error fetching webhooks:', error);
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

    const { url, events, workspaceId } = await req.json();

    if (!url || !events || !Array.isArray(events) || events.length === 0 || !workspaceId) {
      return NextResponse.json(
        { error: 'Missing required fields: url, events, workspaceId' },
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

    // Generate secure whsec_ signing secret key
    const secret = `whsec_${randomBytes(16).toString('hex')}`;

    const webhook = await prisma.webhook.create({
      data: {
        workspaceId,
        url,
        secret,
        events: events as WebhookEvent[],
      },
    });

    return NextResponse.json(webhook, { status: 201 });
  } catch (error: any) {
    console.error('Error creating webhook:', error);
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
    const webhookId = searchParams.get('webhookId');
    const workspaceId = searchParams.get('workspaceId');

    if (!webhookId || !workspaceId) {
      return NextResponse.json(
        { error: 'Missing required parameters: webhookId, workspaceId' },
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

    await prisma.webhook.delete({
      where: { id: webhookId },
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Error deleting webhook:', error);
    return NextResponse.json(
      { error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}
