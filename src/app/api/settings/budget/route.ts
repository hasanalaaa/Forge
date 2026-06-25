/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { auth } from '@/lib/auth';
import { NotificationType } from '@prisma/client';

export async function GET(req: Request) {
  try {
    const session = await auth();
    if (!session?.user || !session.user.id) {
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
      where: {
        workspaceId,
        userId: session.user.id,
      },
    });

    if (!membership) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // 1. Get start of current calendar month
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);

    // 2. Sum spent cost of traces in this month
    const spentAggregate = await prisma.trace.aggregate({
      where: {
        workspaceId,
        createdAt: { gte: startOfMonth },
      },
      _sum: {
        estimatedCost: true,
      },
    });

    const spent = Number(spentAggregate._sum.estimatedCost || 0);

    // 3. Fetch workspace budget limit
    const workspace = await prisma.workspace.findUnique({
      where: { id: workspaceId },
      select: {
        name: true,
        monthlyBudget: true,
      },
    });

    const budget = Number(workspace?.monthlyBudget || 0);

    // 4. Budget breach warning alerts creator
    if (budget > 0) {
      const ratio = spent / budget;
      if (ratio >= 0.8) {
        const thresholdPercent = ratio >= 1.0 ? '100%' : '80%';
        const title = `Budget Alert: ${thresholdPercent} Limit Reached`;
        const message = `Workspace "${workspace?.name}" has spent $${spent.toFixed(4)} of its $${budget.toFixed(2)} monthly budget limit (${Math.round(ratio * 100)}%).`;

        // Check if alert already exists for this month to avoid duplicates
        const existingAlert = await prisma.notification.findFirst({
          where: {
            userId: session.user.id as string,
            workspaceId,
            type: NotificationType.BUDGET_ALERT,
            createdAt: { gte: startOfMonth },
            message: { contains: thresholdPercent },
          },
        });

        if (!existingAlert) {
          await prisma.notification.create({
            data: {
              userId: session.user.id as string,
              workspaceId,
              type: NotificationType.BUDGET_ALERT,
              title,
              message,
            },
          });
        }
      }
    }

    return NextResponse.json({
      spent,
      budget,
    });
  } catch (error: any) {
    console.error('Error fetching budget spent details:', error);
    return NextResponse.json(
      { error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}
