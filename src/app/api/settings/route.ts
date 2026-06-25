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

    const { type, name, slug, monthlyBudget, workspaceId, userName } = await req.json();

    if (type === 'profile') {
      if (!userName) {
        return NextResponse.json({ error: 'Name is required' }, { status: 400 });
      }
      await prisma.user.update({
        where: { id: session.user.id },
        data: { name: userName },
      });
      return NextResponse.json({ success: true });
    }

    if (type === 'workspace') {
      if (!workspaceId || !name || !slug) {
        return NextResponse.json({ error: 'Missing required parameters: workspaceId, name, slug' }, { status: 400 });
      }

      // Check owner or editor permission
      const member = await prisma.workspaceMember.findFirst({
        where: {
          workspaceId,
          userId: session.user.id,
          role: { in: ['OWNER', 'EDITOR'] },
        },
      });

      if (!member) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
      }

      // Check unique slug if it's changing
      const existing = await prisma.workspace.findUnique({
        where: { slug },
      });

      if (existing && existing.id !== workspaceId) {
        return NextResponse.json({ error: 'Workspace slug is already in use.' }, { status: 400 });
      }

      await prisma.workspace.update({
        where: { id: workspaceId },
        data: {
          name,
          slug,
          monthlyBudget: monthlyBudget ? parseFloat(monthlyBudget) : 0,
        },
      });

      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: 'Invalid update type' }, { status: 400 });
  } catch (error: any) {
    console.error('Error updating settings:', error);
    return NextResponse.json(
      { error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}
