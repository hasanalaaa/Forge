import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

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

    const prompts = await prisma.prompt.findMany({
      where: { workspaceId },
      orderBy: { updatedAt: 'desc' },
      include: {
        versions: {
          orderBy: { version: 'desc' },
          take: 1,
        },
      },
    });

    return NextResponse.json(prompts);
  } catch (error) {
    console.error('Error fetching prompts:', error);
    return NextResponse.json(
      { error: 'Internal Server Error' },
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

    const { name, description, tags, userPrompt, systemPrompt, workspaceId } = await req.json();

    if (!name || !userPrompt || !workspaceId) {
      return NextResponse.json(
        { error: 'Missing required parameters: name, userPrompt, workspaceId' },
        { status: 400 }
      );
    }

    // Create prompt and its version 1 in a transaction
    const newPrompt = await prisma.$transaction(async (tx) => {
      const prompt = await tx.prompt.create({
        data: {
          workspaceId,
          name,
          description: description || null,
          tags: tags || [],
        },
      });

      await tx.promptVersion.create({
        data: {
          promptId: prompt.id,
          version: 1,
          systemPrompt: systemPrompt || null,
          userPrompt,
          commitMessage: 'Initial template setup',
        },
      });

      return prompt;
    });

    return NextResponse.json(newPrompt, { status: 201 });
  } catch (error) {
    console.error('Error creating prompt:', error);
    return NextResponse.json(
      { error: 'Internal Server Error' },
      { status: 500 }
    );
  }
}
