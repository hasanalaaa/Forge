/* eslint-disable @typescript-eslint/no-explicit-any */
import { redis } from '../redis';
import { prisma } from '../prisma';
import { runJudge, calculateBLEU, calculateROUGE, calculateCosineSimilarity } from '../judges';
import { getLanguageModel } from '../llm/factory';
import { generateText } from 'ai';
import { LLMProviderEnum, TraceStatus } from '@prisma/client';
import { calculateCost } from '../llm/types';

interface EvalJobPayload {
  type: 'eval';
  runId: string;
  model: string;
  provider: LLMProviderEnum;
}

interface ABTestJobPayload {
  type: 'ab-test';
  abTestId: string;
  model: string;
  provider: LLMProviderEnum;
}

type JobPayload = EvalJobPayload | ABTestJobPayload;

// In-memory queue fallback if Redis is unavailable
const memoryQueue: JobPayload[] = [];
let isWorkerRunning = false;

function compilePrompt(template: string, variables: Record<string, any>): string {
  let compiled = template;
  for (const [key, value] of Object.entries(variables)) {
    const regex = new RegExp(`\\{\\{\\s*${key}\\s*\\}\\}`, 'g');
    compiled = compiled.replace(regex, String(value));
  }
  return compiled;
}

export async function enqueueEvaluation(payload: Omit<EvalJobPayload, 'type'>) {
  const fullPayload: EvalJobPayload = { type: 'eval', ...payload };
  if (redis) {
    try {
      await redis.lpush('forge:eval_queue', JSON.stringify(fullPayload));
      console.info(`[eval:queue] Enqueued Eval run: ${payload.runId}`);
      return;
    } catch (err) {
      console.error('[eval:queue] Failed to enqueue to Redis, falling back to memory:', err);
    }
  }
  
  memoryQueue.push(fullPayload);
  console.info(`[eval:queue] Enqueued Eval run in memory: ${payload.runId}`);
  if (!isWorkerRunning) triggerLocalWorker();
}

export async function enqueueABTest(payload: Omit<ABTestJobPayload, 'type'>) {
  const fullPayload: ABTestJobPayload = { type: 'ab-test', ...payload };
  if (redis) {
    try {
      await redis.lpush('forge:eval_queue', JSON.stringify(fullPayload));
      console.info(`[eval:queue] Enqueued A/B test run: ${payload.abTestId}`);
      return;
    } catch (err) {
      console.error('[eval:queue] Failed to enqueue to Redis, falling back to memory:', err);
    }
  }
  
  memoryQueue.push(fullPayload);
  console.info(`[eval:queue] Enqueued A/B test run in memory: ${payload.abTestId}`);
  if (!isWorkerRunning) triggerLocalWorker();
}

function triggerLocalWorker() {
  runWorkerLoop().catch((err) => console.error('[eval:worker] Worker loop crashed:', err));
}

export async function startEvaluationWorker() {
  if (isWorkerRunning) return;
  isWorkerRunning = true;
  triggerLocalWorker();
}

async function runWorkerLoop() {
  console.info('[eval:worker] Background worker loop started.');
  
  while (true) {
    let job: JobPayload | null = null;

    if (redis) {
      try {
        const raw = await redis.rpop('forge:eval_queue');
        if (raw) {
          job = JSON.parse(raw) as JobPayload;
        }
      } catch (err) {
        console.error('[eval:worker] Redis pop error:', err);
      }
    }

    if (!job && memoryQueue.length > 0) {
      job = memoryQueue.shift() || null;
    }

    if (job) {
      try {
        if (job.type === 'eval') {
          await processEvaluationJob(job);
        } else if (job.type === 'ab-test') {
          await processABTestJob(job);
        }
      } catch (err) {
        console.error('[eval:worker] Error processing job:', err);
      }
    } else {
      await new Promise((resolve) => setTimeout(resolve, 2000));
    }
  }
}

async function processEvaluationJob(job: EvalJobPayload) {
  const { runId, model, provider } = job;
  console.info(`[eval:worker] Processing Run ${runId}...`);

  const run = await prisma.evalRun.findUnique({
    where: { id: runId },
    include: {
      suite: true,
      promptVersion: true,
    },
  });

  if (!run) {
    console.error(`[eval:worker] Run ${runId} not found in database.`);
    return;
  }

  await prisma.evalRun.update({
    where: { id: runId },
    data: {
      status: 'RUNNING',
      startedAt: new Date(),
    },
  });

  const dataset = (run.suite.datasetRows || []) as Array<{
    input: Record<string, string>;
    expected?: string;
  }>;
  const judges = (run.suite.judges || []) as Array<{
    type: string;
    config?: any;
  }>;

  const totalCases = dataset.length;
  if (totalCases === 0) {
    await prisma.evalRun.update({
      where: { id: runId },
      data: {
        status: 'COMPLETED',
        progress: 100,
        completedAt: new Date(),
      },
    });
    return;
  }

  let passedCases = 0;
  let failedCases = 0;

  let modelInstance: any;
  try {
    modelInstance = getLanguageModel(provider, model);
  } catch (err) {
    console.error(`[eval:worker] Failed to resolve language model:`, err);
    await prisma.evalRun.update({
      where: { id: runId },
      data: {
        status: 'FAILED',
        completedAt: new Date(),
      },
    });
    try {
      const { triggerWebhookEvent } = await import('../webhooks');
      await triggerWebhookEvent(run.suite.workspaceId, 'EVAL_RUN_FAILED', {
        runId,
        suiteId: run.suiteId,
        suiteName: run.suite.name,
        error: 'Failed to resolve language model config.',
      });
    } catch (e) {
      console.error('[eval:worker] Webhook trigger error:', e);
    }
    return;
  }

  for (let index = 0; index < dataset.length; index++) {
    const testcase = dataset[index]!;
    const caseStartTime = Date.now();
    let responseText = '';
    let traceId: string | null = null;
    let traceStatus: TraceStatus = 'COMPLETED';
    let errorMessage: string | null = null;
    let promptTokens = 0;
    let completionTokens = 0;
    let totalTokens = 0;
    let estimatedCost = 0;

    const compiledUserPrompt = compilePrompt(run.promptVersion?.userPrompt || '', testcase.input);
    const compiledSystemPrompt = run.promptVersion?.systemPrompt 
      ? compilePrompt(run.promptVersion.systemPrompt, testcase.input)
      : undefined;

    try {
      const response = await generateText({
        model: modelInstance,
        messages: [
          ...(compiledSystemPrompt ? [{ role: 'system' as const, content: compiledSystemPrompt }] : []),
          { role: 'user' as const, content: compiledUserPrompt },
        ],
        temperature: 0.1,
      });

      responseText = response.text;
      promptTokens = (response.usage as any)?.promptTokens ?? 0;
      completionTokens = (response.usage as any)?.completionTokens ?? 0;
      totalTokens = (response.usage as any)?.totalTokens ?? 0;
      estimatedCost = calculateCost(model, promptTokens, completionTokens);
    } catch (err: any) {
      traceStatus = 'ERROR';
      errorMessage = err.message || 'LLM generation failed.';
    }

    try {
      const trace = await prisma.trace.create({
        data: {
          workspaceId: run.suite.workspaceId,
          promptId: run.promptVersion?.promptId || null,
          promptVersionId: run.promptVersionId,
          provider,
          model,
          status: traceStatus,
          requestPayload: {
            prompt: compiledUserPrompt,
            systemPrompt: compiledSystemPrompt,
            variables: testcase.input,
          },
          responseText: traceStatus === 'COMPLETED' ? responseText : null,
          errorMessage,
          promptTokens,
          completionTokens,
          totalTokens,
          latencyMs: Date.now() - caseStartTime,
          estimatedCost,
          completedAt: new Date(),
        },
      });
      traceId = trace.id;
    } catch (dbErr) {
      console.error('[eval:worker] Failed to create Trace:', dbErr);
    }

    let allPassed = true;
    const scoresMap: Record<string, number> = {};
    const judgeOutputs: Record<string, any> = {};

    for (const judge of judges) {
      try {
        const judgeResult = await runJudge(judge.type as any, {
          input: testcase.input,
          expected: testcase.expected || null,
          actual: responseText,
          trace: {
            latencyMs: Date.now() - caseStartTime,
            estimatedCost,
          },
          config: judge.config || {},
        });

        if (!judgeResult.passed) {
          allPassed = false;
        }

        scoresMap[judge.type] = judgeResult.score;
        judgeOutputs[judge.type] = {
          passed: judgeResult.passed,
          score: judgeResult.score,
          reason: judgeResult.reason,
          metadata: judgeResult.metadata || {},
        };

        await prisma.evalResult.create({
          data: {
            runId,
            traceId,
            input: testcase.input,
            expected: testcase.expected || null,
            actual: responseText,
            passed: judgeResult.passed,
            scores: { [judge.type]: judgeResult.score },
            judgeType: judge.type as any,
            judgeOutput: judgeOutputs[judge.type],
            latencyMs: Date.now() - caseStartTime,
          },
        });
      } catch (judgeErr: any) {
        console.error(`[eval:worker] Judge ${judge.type} failed:`, judgeErr);
        allPassed = false;
      }
    }

    if (allPassed && traceStatus === 'COMPLETED') {
      passedCases++;
    } else {
      failedCases++;
    }

    const progressPercent = Number((((index + 1) / totalCases) * 100).toFixed(2));
    await prisma.evalRun.update({
      where: { id: runId },
      data: {
        progress: progressPercent,
        passedCases,
        failedCases,
      },
    });
  }

  await prisma.evalRun.update({
    where: { id: runId },
    data: {
      status: 'COMPLETED',
      completedAt: new Date(),
    },
  });

  try {
    const workspaceMembers = await prisma.workspaceMember.findMany({
      where: { workspaceId: run.suite.workspaceId },
      select: { userId: true },
    });
    for (const member of workspaceMembers) {
      await prisma.notification.create({
        data: {
          userId: member.userId,
          workspaceId: run.suite.workspaceId,
          type: 'EVAL_COMPLETE',
          title: 'Evaluation Completed',
          message: `Evaluation run for suite "${run.suite.name}" is completed. Success: ${passedCases}/${totalCases}.`,
          metadata: { runId, suiteId: run.suiteId },
        },
      });
    }
  } catch (notifyErr) {
    console.error('[eval:worker] Notification error:', notifyErr);
  }

  try {
    const { triggerWebhookEvent } = await import('../webhooks');
    await triggerWebhookEvent(run.suite.workspaceId, 'EVAL_RUN_COMPLETED', {
      runId,
      suiteId: run.suiteId,
      suiteName: run.suite.name,
      totalCases,
      passedCases,
      failedCases,
    });
  } catch (webhookErr) {
    console.error('[eval:worker] Webhook trigger error:', webhookErr);
  }
}

async function processABTestJob(job: ABTestJobPayload) {
  const { abTestId, model, provider } = job;
  console.info(`[eval:worker:ab] Processing A/B Test ${abTestId}...`);

  const abTest = await prisma.aBTest.findUnique({
    where: { id: abTestId },
    include: {
      versionA: { include: { prompt: true } },
      versionB: { include: { prompt: true } },
    },
  });

  if (!abTest) {
    console.error(`[eval:worker:ab] A/B Test ${abTestId} not found.`);
    return;
  }

  await prisma.aBTest.update({
    where: { id: abTestId },
    data: {
      status: 'RUNNING',
      startedAt: new Date(),
    },
  });

  const dataset = (abTest.datasetRows || []) as Array<{
    input: Record<string, string>;
    expected?: string;
  }>;

  const totalCases = dataset.length;
  if (totalCases === 0) {
    await prisma.aBTest.update({
      where: { id: abTestId },
      data: {
        status: 'COMPLETED',
        completedAt: new Date(),
      },
    });
    return;
  }

  let modelInstance: any;
  try {
    modelInstance = getLanguageModel(provider, model);
  } catch (err) {
    console.error(`[eval:worker:ab] Failed to resolve LLM:`, err);
    await prisma.aBTest.update({
      where: { id: abTestId },
      data: { status: 'CANCELLED' },
    });
    return;
  }

  const resultsA: any[] = [];
  const resultsB: any[] = [];

  for (let index = 0; index < dataset.length; index++) {
    const testcase = dataset[index]!;
    
    // Evaluate Variant A
    const startTimeA = Date.now();
    let textA = '';
    let costA = 0;
    let errorA: string | null = null;
    try {
      const promptA = compilePrompt(abTest.versionA.userPrompt, testcase.input);
      const sysPromptA = abTest.versionA.systemPrompt 
        ? compilePrompt(abTest.versionA.systemPrompt, testcase.input)
        : undefined;

      const res = await generateText({
        model: modelInstance,
        messages: [
          ...(sysPromptA ? [{ role: 'system' as const, content: sysPromptA }] : []),
          { role: 'user' as const, content: promptA },
        ],
        temperature: 0.1,
      });
      textA = res.text;
      costA = calculateCost(model, (res.usage as any)?.promptTokens ?? 0, (res.usage as any)?.completionTokens ?? 0);
    } catch (e: any) {
      errorA = e.message || 'Error occurred';
    }
    const latencyA = Date.now() - startTimeA;

    // Evaluate Variant B
    const startTimeB = Date.now();
    let textB = '';
    let costB = 0;
    let errorB: string | null = null;
    try {
      const promptB = compilePrompt(abTest.versionB.userPrompt, testcase.input);
      const sysPromptB = abTest.versionB.systemPrompt 
        ? compilePrompt(abTest.versionB.systemPrompt, testcase.input)
        : undefined;

      const res = await generateText({
        model: modelInstance,
        messages: [
          ...(sysPromptB ? [{ role: 'system' as const, content: sysPromptB }] : []),
          { role: 'user' as const, content: promptB },
        ],
        temperature: 0.1,
      });
      textB = res.text;
      costB = calculateCost(model, (res.usage as any)?.promptTokens ?? 0, (res.usage as any)?.completionTokens ?? 0);
    } catch (e: any) {
      errorB = e.message || 'Error occurred';
    }
    const latencyB = Date.now() - startTimeB;

    const expected = testcase.expected || '';

    // Calculate quality metrics
    const bleuA = calculateBLEU(textA, expected);
    const bleuB = calculateBLEU(textB, expected);
    
    const rougeA = calculateROUGE(textA, expected);
    const rougeB = calculateROUGE(textB, expected);

    const semanticA = calculateCosineSimilarity(textA, expected);
    const semanticB = calculateCosineSimilarity(textB, expected);

    resultsA.push({
      input: testcase.input,
      actual: textA,
      error: errorA,
      latencyMs: latencyA,
      cost: costA,
      bleu: bleuA,
      rouge: rougeA,
      semantic: semanticA,
    });

    resultsB.push({
      input: testcase.input,
      actual: textB,
      error: errorB,
      latencyMs: latencyB,
      cost: costB,
      bleu: bleuB,
      rouge: rougeB,
      semantic: semanticB,
    });
  }

  await prisma.aBTest.update({
    where: { id: abTestId },
    data: {
      status: 'COMPLETED',
      resultsA: resultsA as any,
      resultsB: resultsB as any,
      completedAt: new Date(),
    },
  });

  console.info(`[eval:worker:ab] Completed A/B Test ${abTestId}.`);
}
