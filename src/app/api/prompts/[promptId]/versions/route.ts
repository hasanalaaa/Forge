import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function POST(
  req: Request,
  { params }: { params: Promise<{ promptId: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { promptId } = await params;
    const { userPrompt, systemPrompt, commitMessage } = await req.json();

    if (!userPrompt) {
      return NextResponse.json(
        { error: 'User prompt content is required' },
        { status: 400 }
      );
    }

    // Verify prompt exists and belongs to a workspace the user is in
    const prompt = await prisma.prompt.findUnique({
      where: { id: promptId },
    });

    if (!prompt) {
      return NextResponse.json({ error: 'Prompt not found' }, { status: 404 });
    }

    // Find the latest version number
    const latestVersion = await prisma.promptVersion.findFirst({
      where: { promptId },
      orderBy: { version: 'desc' },
    });

    const nextVersionNumber = latestVersion ? latestVersion.version + 1 : 1;

    // Create new version and update parent prompt's updatedAt
    const newVersion = await prisma.$transaction(async (tx) => {
      const version = await tx.promptVersion.create({
        data: {
          promptId,
          version: nextVersionNumber,
          systemPrompt: systemPrompt || null,
          userPrompt,
          commitMessage: commitMessage || `Update to version ${nextVersionNumber}`,
        },
      });

      await tx.prompt.update({
        where: { id: promptId },
        data: { updatedAt: new Date() },
      });

      return version;
    });

    return NextResponse.json(newVersion, { status: 201 });
  } catch (error) {
    console.error('Error creating prompt version:', error);
    return NextResponse.json(
      { error: 'Internal Server Error' },
      { status: 500 }
    );
  }
}
