/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from 'next/server';
import { streamText } from 'ai';
import { getLanguageModel } from '@/lib/llm/factory';
import { calculateCost } from '@/lib/llm/types';
import { prisma } from '@/lib/prisma';
import { LLMProviderEnum } from '@prisma/client';

export async function POST(req: Request) {
  const startTime = Date.now();
  let traceId: string | null = null;

  try {
    const {
      provider,
      model,
      prompt,
      params,
      workspaceId,
      promptId,
      promptVersionId,
    } = await req.json();

    // 1. Basic validation
    if (!provider || !model || !prompt || !workspaceId) {
      return NextResponse.json(
        { error: 'Missing required parameters: provider, model, prompt, workspaceId' },
        { status: 400 }
      );
    }

    // 2. Initialize trace in database in RUNNING state
    const trace = await prisma.trace.create({
      data: {
        workspaceId,
        promptId: promptId || null,
        promptVersionId: promptVersionId || null,
        provider: provider as LLMProviderEnum,
        model,
        status: 'RUNNING',
        requestPayload: { prompt, params: params || {} },
        temperature: params?.temperature ?? 0.7,
        maxTokens: params?.maxTokens ?? 1024,
        metadata: {},
      },
    });
    traceId = trace.id;

    // 3. Listen for client aborts (disconnects mid-stream)
    req.signal.addEventListener('abort', async () => {
      if (traceId) {
        try {
          await prisma.trace.updateMany({
            where: { id: traceId, status: 'RUNNING' },
            data: {
              status: 'CANCELLED',
              completedAt: new Date(),
              latencyMs: Date.now() - startTime,
            },
          });
          console.info(`⚠️ Trace ${traceId} was aborted by client and marked as CANCELLED.`);
        } catch (dbErr) {
          console.error('Failed to update trace on client abort:', dbErr);
        }
      }
    });

    // 4. Resolve the language model instance
    const languageModel = getLanguageModel(provider as LLMProviderEnum, model);

    // 5. Initialize the stream
    const systemPrompt = params?.systemPrompt || undefined;
    const result = streamText({
      model: languageModel as any,
      messages: [
        ...(systemPrompt ? [{ role: 'system' as const, content: systemPrompt }] : []),
        { role: 'user' as const, content: prompt },
      ],
      temperature: params?.temperature,
      maxTokens: params?.maxTokens,
      topP: params?.topP,
      frequencyPenalty: params?.frequencyPenalty,
      presencePenalty: params?.presencePenalty,
      async onFinish({ text, usage }: { text: string; usage: any }) {
        const latencyMs = Date.now() - startTime;
        const usageAny = usage as any;
        const pTokens = usageAny?.promptTokens ?? 0;
        const cTokens = usageAny?.completionTokens ?? 0;
        const totalTokens = usageAny?.totalTokens ?? 0;
        const estimatedCost = calculateCost(model, pTokens, cTokens);

        if (traceId) {
          try {
            await prisma.trace.update({
              where: { id: traceId },
              data: {
                status: 'COMPLETED',
                responseText: text,
                promptTokens: pTokens,
                completionTokens: cTokens,
                totalTokens,
                estimatedCost,
                latencyMs,
                completedAt: new Date(),
              },
            });
            console.info(`✅ Trace ${traceId} successfully completed and saved.`);
          } catch (dbErr) {
            console.error('Failed to update trace on completion:', dbErr);
          }
        }
      },
      onError(err: any) {
        console.error('Error during LLM streaming:', err);
        if (traceId) {
          prisma.trace.update({
            where: { id: traceId },
            data: {
              status: 'ERROR',
              errorMessage: err instanceof Error ? err.message : String(err),
              completedAt: new Date(),
              latencyMs: Date.now() - startTime,
            },
          }).catch((dbErr) => {
            console.error('Failed to save error status to trace:', dbErr);
          });
        }
      }
    } as any);

    return result.toTextStreamResponse();
  } catch (error) {
    console.error('Stream route error:', error);
    if (traceId) {
      try {
        await prisma.trace.update({
          where: { id: traceId },
          data: {
            status: 'ERROR',
            errorMessage: error instanceof Error ? error.message : String(error),
            completedAt: new Date(),
            latencyMs: Date.now() - startTime,
          },
        });
      } catch (dbErr) {
        console.error('Failed to update trace on route error:', dbErr);
      }
    }
    return NextResponse.json(
      { error: 'Internal Server Error' },
      { status: 500 }
    );
  }
}
