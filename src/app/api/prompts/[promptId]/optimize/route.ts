/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { auth } from '@/lib/auth';
import { streamText } from 'ai';
import { createAnthropic } from '@ai-sdk/anthropic';

interface RouteParams {
  params: Promise<{
    promptId: string;
  }>;
}

export async function POST(req: Request, { params }: RouteParams) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { promptId } = await params;

    // 1. Fetch the Prompt template
    const promptObj = await prisma.prompt.findUnique({
      where: { id: promptId },
      include: {
        versions: {
          orderBy: { version: 'desc' },
          take: 1,
        },
      },
    });

    if (!promptObj) {
      return NextResponse.json({ error: 'Prompt template not found' }, { status: 404 });
    }

    // 2. Fetch last 20 failed or low-scoring traces, fallback to recent traces if none failed
    let traces = await prisma.trace.findMany({
      where: {
        promptId,
        OR: [
          { status: 'ERROR' },
          { evalResults: { some: { passed: false } } },
        ],
      },
      orderBy: { createdAt: 'desc' },
      take: 20,
      include: {
        evalResults: true,
      },
    });

    if (traces.length === 0) {
      traces = await prisma.trace.findMany({
        where: { promptId },
        orderBy: { createdAt: 'desc' },
        take: 20,
        include: {
          evalResults: true,
        },
      });
    }

    const currentVersion = promptObj.versions[0];
    const systemPromptText = currentVersion?.systemPrompt || '';
    const userPromptText = currentVersion?.userPrompt || '';

    // 3. Format traces logs for Claude context
    let formattedLogs = '';
    traces.forEach((t, i) => {
      const payload = (t.requestPayload || {}) as any;
      const vars = payload.variables ? JSON.stringify(payload.variables) : 'None';
      const output = t.responseText || '—';
      const error = t.errorMessage || 'None';
      
      const failures = t.evalResults
        .filter((r) => !r.passed)
        .map((r) => `${r.judgeType}: ${r.expected ? `Expected "${r.expected}" but actual response failed` : 'Failed metric check'}`)
        .join('; ');

      formattedLogs += `\n[Trace #${i + 1} - ID: ${t.id}]\n`;
      formattedLogs += `- Inputs: ${vars}\n`;
      formattedLogs += `- Response: "${output}"\n`;
      formattedLogs += `- Error: ${error}\n`;
      if (failures) {
        formattedLogs += `- Metric Failures: ${failures}\n`;
      }
    });

    // 4. Construct meta-prompt instructions
    const metaPrompt = `
You are an elite Prompt Engineer. Your objective is to optimize a prompt template based on recent run logs, failures, and evaluation errors.

---
CURRENT PROMPT TEMPLATE:
System Prompt:
${systemPromptText}

User Prompt:
${userPromptText}

---
RECENT RUN LOGS & FAILURE DETAILS:
${formattedLogs || 'No historical logs available yet.'}

---
CRITICAL INSTRUCTIONS:
1. Analyze the inputs that led to errors, hallucinations, or failed evaluations.
2. Identify patterns (e.g. model ignoring constraints, failing JSON output schema, parsing bugs).
3. Suggest concrete prompt refinements (adding formatting rules, clarifying variables, specifying output structures).
4. Provide the fully optimized System Prompt and User Prompt template clearly separated under markdown headers.

Stream back your reasoning, followed by a clear, drop-in replacement prompt suggestion. Use the following markdown structure at the end of your response so the user can easily copy and apply it:

### OPTIMIZED SYSTEM PROMPT:
\`\`\`markdown
[optimized system instructions here]
\`\`\`

### OPTIMIZED USER PROMPT:
\`\`\`markdown
[optimized user template here]
\`\`\`
`;

    // 5. Initialize Anthropic client
    const anthropicKey = process.env.ANTHROPIC_API_KEY || 'mock-anthropic-key';
    const anthropic = createAnthropic({
      apiKey: anthropicKey,
    });

    // 6. Stream suggestion back
    const modelInstance = anthropic('claude-3-5-sonnet-20241022');
    const result = streamText({
      model: modelInstance as any,
      prompt: metaPrompt,
      temperature: 0.2,
    });

    return result.toTextStreamResponse();
  } catch (error: any) {
    console.error('[api:prompts:optimize] POST error:', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}
