/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { auth } from '@/lib/auth';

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
      where: {
        workspaceId,
        userId: session.user.id,
      },
    });

    if (!membership) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    // 1. Token & Cost Trends by Day and Model (Raw Postgres for high performance grouping)
    const trends = await prisma.$queryRaw`
      SELECT 
        DATE_TRUNC('day', "createdAt") as day,
        model,
        SUM("totalTokens") as "totalTokens",
        SUM("promptTokens") as "promptTokens",
        SUM("completionTokens") as "completionTokens",
        SUM("estimatedCost") as "estimatedCost",
        AVG("latencyMs") as "avgLatency",
        COUNT(*) as "count"
      FROM "Trace"
      WHERE "workspaceId" = ${workspaceId}
        AND "createdAt" >= ${thirtyDaysAgo}
      GROUP BY day, model
      ORDER BY day ASC
    `;

    // Map raw BigInts and decimals to JS Numbers to avoid JSON serialization errors
    const formattedTrends = (trends as any[]).map((row) => ({
      day: row.day,
      model: row.model,
      totalTokens: Number(row.totalTokens || 0),
      promptTokens: Number(row.promptTokens || 0),
      completionTokens: Number(row.completionTokens || 0),
      estimatedCost: Number(row.estimatedCost || 0),
      avgLatency: Number(row.avgLatency || 0),
      count: Number(row.count || 0),
    }));

    // 2. Evaluation Pass Rate Trend by Day
    const evalTrends = await prisma.$queryRaw`
      SELECT 
        DATE_TRUNC('day', er."createdAt") as day,
        er.passed,
        COUNT(*) as count
      FROM "EvalResult" er
      JOIN "EvalRun" run ON er."runId" = run.id
      JOIN "EvalSuite" suite ON run."suiteId" = suite.id
      WHERE suite."workspaceId" = ${workspaceId}
        AND er."createdAt" >= ${thirtyDaysAgo}
      GROUP BY day, er.passed
      ORDER BY day ASC
    `;

    const formattedEvalTrends = (evalTrends as any[]).map((row) => ({
      day: row.day,
      passed: row.passed,
      count: Number(row.count || 0),
    }));

    // 3. Latency Distribution List for Histogram
    const latencies = await prisma.trace.findMany({
      where: {
        workspaceId,
        createdAt: { gte: thirtyDaysAgo },
        latencyMs: { not: null },
      },
      select: {
        latencyMs: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
      take: 2000,
    });

    const formattedLatencies = latencies.map((l) => l.latencyMs as number);

    // 4. Model share counts
    const modelShare = await prisma.trace.groupBy({
      by: ['model'],
      where: {
        workspaceId,
        createdAt: { gte: thirtyDaysAgo },
      },
      _count: {
        id: true,
      },
      _sum: {
        totalTokens: true,
      },
    });

    const formattedModelShare = modelShare.map((m) => ({
      model: m.model,
      count: m._count.id,
      totalTokens: Number(m._sum.totalTokens || 0),
    }));

    // 5. Model Comparison Radar (Average cost, latency, and eval pass rates)
    const modelRadar = await prisma.$queryRaw`
      SELECT 
        t.model,
        AVG(t."latencyMs") as "avgLatency",
        AVG(t."estimatedCost") as "avgCost",
        COUNT(CASE WHEN er.passed = true THEN 1 END)::float / NULLIF(COUNT(er.id), 0) as "passRate"
      FROM "Trace" t
      LEFT JOIN "EvalResult" er ON t.id = er."traceId"
      WHERE t."workspaceId" = ${workspaceId}
        AND t."createdAt" >= ${thirtyDaysAgo}
      GROUP BY t.model
    `;

    const formattedRadar = (modelRadar as any[]).map((row) => ({
      model: row.model,
      avgLatency: Number(row.avgLatency || 0),
      avgCost: Number(row.avgCost || 0),
      passRate: Number(row.passRate || 0),
    }));

    // 6. Aggregated Workspace Totals (Cost & Tokens)
    const totals = await prisma.trace.aggregate({
      where: {
        workspaceId,
        createdAt: { gte: thirtyDaysAgo },
      },
      _sum: {
        estimatedCost: true,
        totalTokens: true,
      },
      _count: {
        id: true,
      },
    });

    return NextResponse.json({
      trends: formattedTrends,
      evalTrends: formattedEvalTrends,
      latencies: formattedLatencies,
      modelShare: formattedModelShare,
      radar: formattedRadar,
      totals: {
        totalCost: Number(totals._sum.estimatedCost || 0),
        totalTokens: Number(totals._sum.totalTokens || 0),
        totalTraces: totals._count.id,
      },
    });
  } catch (error: any) {
    console.error('Error fetching metrics:', error);
    return NextResponse.json(
      { error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}
