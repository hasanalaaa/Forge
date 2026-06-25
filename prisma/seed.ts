import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seeding...');

  // 1. Clean up database
  await prisma.evalResult.deleteMany({});
  await prisma.evalRun.deleteMany({});
  await prisma.evalSuite.deleteMany({});
  await prisma.trace.deleteMany({});
  await prisma.promptVersion.deleteMany({});
  await prisma.prompt.deleteMany({});
  await prisma.workspaceMember.deleteMany({});
  await prisma.workspace.deleteMany({});
  await prisma.user.deleteMany({});

  console.log('🧹 Existing data cleared.');

  // 2. Create default user
  const salt = await bcrypt.genSalt(10);
  const passwordHash = await bcrypt.hash('password123', salt);

  const testUser = await prisma.user.create({
    data: {
      name: 'Jane Doe',
      email: 'test@example.com',
      passwordHash,
    },
  });
  console.log(`👤 Created user: ${testUser.email}`);

  // 3. Create workspace
  const workspace = await prisma.workspace.create({
    data: {
      name: "Acme Corp Workspace",
      slug: "acme-corp-workspace",
      ownerId: testUser.id,
      plan: 'PRO',
      monthlyBudget: 250,
      currentSpend: 45.82,
    },
  });
  console.log(`💼 Created workspace: ${workspace.name}`);

  // 4. Add member
  await prisma.workspaceMember.create({
    data: {
      workspaceId: workspace.id,
      userId: testUser.id,
      role: 'OWNER',
    },
  });

  // 5. Create Prompts and Prompt Versions
  const prompt1 = await prisma.prompt.create({
    data: {
      name: 'Summarization Model',
      description: 'Condenses news articles into bullet points.',
      workspaceId: workspace.id,
      tags: ['production', 'utility'],
    },
  });

  await prisma.promptVersion.create({
    data: {
      promptId: prompt1.id,
      version: 1,
      systemPrompt: 'You are a professional editor. Summarize the text provided in exactly three bullet points.',
      userPrompt: 'Summarize the following text:\n\n{{text}}',
      commitMessage: 'Initial prompt layout',
    },
  });

  const version2 = await prisma.promptVersion.create({
    data: {
      promptId: prompt1.id,
      version: 2,
      systemPrompt: 'You are a professional editor. Summarize the text in exactly three bullet points. Use clean and professional language.',
      userPrompt: 'Please summarize the following text:\n\n{{text}}',
      commitMessage: 'Add politeness and clarity guidelines',
    },
  });

  const prompt2 = await prisma.prompt.create({
    data: {
      name: 'JSON Entity Extractor',
      description: 'Extracts names, locations, and dates from raw inputs.',
      workspaceId: workspace.id,
      tags: ['extraction'],
    },
  });

  const version2_1 = await prisma.promptVersion.create({
    data: {
      promptId: prompt2.id,
      version: 1,
      systemPrompt: 'You are an API extraction server. Return ONLY a valid JSON object matching this schema: { names: string[], locations: string[] }.',
      userPrompt: 'Extract entities from this context:\n\n{{context}}',
      commitMessage: 'Base extraction schema configuration',
    },
  });

  console.log(`📝 Created prompts and versions.`);

  // 6. Create Traces
  const trace1 = await prisma.trace.create({
    data: {
      workspaceId: workspace.id,
      promptId: prompt1.id,
      promptVersionId: version2.id,
      provider: 'OPENAI',
      model: 'gpt-4o',
      status: 'COMPLETED',
      requestPayload: { text: "OpenAI announced a new GPT-4o model that offers GPT-4 class intelligence but is much faster and cheaper than GPT-4 Turbo. It handles voice, text, and vision in real time, and is available for free users too." },
      responseText: "- GPT-4o is faster and cheaper than GPT-4 Turbo.\n- It handles voice, text, and vision in real time.\n- Available for free and paid users.",
      promptTokens: 45,
      completionTokens: 38,
      totalTokens: 83,
      latencyMs: 148,
      estimatedCost: 0.000415,
      temperature: 0.7,
      maxTokens: 150,
      completedAt: new Date(Date.now() - 2 * 60 * 1000),
    },
  });

  await prisma.trace.create({
    data: {
      workspaceId: workspace.id,
      promptId: prompt2.id,
      promptVersionId: version2_1.id,
      provider: 'ANTHROPIC',
      model: 'claude-3-5-sonnet',
      status: 'COMPLETED',
      requestPayload: { context: "Alice and Bob visited Paris in June 2026." },
      responseText: JSON.stringify({ names: ["Alice", "Bob"], locations: ["Paris"] }),
      promptTokens: 120,
      completionTokens: 45,
      totalTokens: 165,
      latencyMs: 380,
      estimatedCost: 0.001035,
      temperature: 0.2,
      maxTokens: 200,
      completedAt: new Date(Date.now() - 10 * 60 * 1000),
    },
  });

  console.log(`🔍 Created tracing logs.`);

  // 7. Create Evaluation Suites
  const evalSuite = await prisma.evalSuite.create({
    data: {
      workspaceId: workspace.id,
      name: 'Summarizer Quality Check',
      description: 'Tests bullet point counts and general quality heuristics.',
      datasetRows: [
        { text: 'A quick brown fox jumps over the lazy dog.' },
        { text: 'The global economy is facing headwinds due to interest rate policy shifts.' },
      ],
      judges: [
        { type: 'REGEX', config: { pattern: '^\\-\\s' } },
        { type: 'LATENCY_THRESHOLD', config: { maxLatencyMs: 300 } },
      ],
    },
  });

  const evalRun1 = await prisma.evalRun.create({
    data: {
      suiteId: evalSuite.id,
      promptVersionId: version2.id,
      status: 'COMPLETED',
      totalCases: 2,
      passedCases: 2,
      failedCases: 0,
      progress: 1.0,
      startedAt: new Date(Date.now() - 60 * 60 * 1000),
      completedAt: new Date(Date.now() - 60 * 60 * 1000 + 5000),
    },
  });

  await prisma.evalResult.create({
    data: {
      runId: evalRun1.id,
      traceId: trace1.id,
      input: { text: "OpenAI announced a new GPT-4o model..." },
      expected: "- Point 1\n- Point 2\n- Point 3",
      actual: "- GPT-4o is faster and cheaper...\n- It handles voice...\n- Available for free...",
      passed: true,
      judgeType: 'REGEX',
      scores: { regexMatch: 1 },
      latencyMs: 148,
    },
  });

  console.log(`🧪 Created evaluation suites and test cases.`);
  console.log('✅ Seeding complete!');
}

main()
  .catch((e) => {
    console.error('❌ Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
