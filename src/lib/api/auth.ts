import { createHash } from 'crypto';
import { prisma } from '@/lib/prisma';

export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export async function validateApiKey(request: Request): Promise<string | null> {
  try {
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return null;
    }

    const token = authHeader.substring(7).trim();
    if (!token) {
      return null;
    }

    const hashedToken = hashToken(token);

    const tokenRecord = await prisma.workspaceToken.findUnique({
      where: { tokenHash: hashedToken },
    });

    if (!tokenRecord) {
      return null;
    }

    // Check if revoked
    if (tokenRecord.revokedAt) {
      return null;
    }

    // Check if expired
    if (tokenRecord.expiresAt && tokenRecord.expiresAt < new Date()) {
      return null;
    }

    // Update lastUsedAt asynchronously
    await prisma.workspaceToken.update({
      where: { id: tokenRecord.id },
      data: { lastUsedAt: new Date() },
    });

    return tokenRecord.workspaceId;
  } catch (error) {
    console.error('Error validating API key:', error);
    return null;
  }
}
