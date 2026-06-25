/* eslint-disable @typescript-eslint/no-explicit-any */
import { prisma } from './prisma';
import { createHmac } from 'crypto';
import { WebhookEvent } from '@prisma/client';

export async function triggerWebhookEvent(
  workspaceId: string,
  event: WebhookEvent,
  payload: Record<string, any>
) {
  try {
    // 1. Fetch active webhooks subscribed to this event in the workspace
    const webhooks = await prisma.webhook.findMany({
      where: {
        workspaceId,
        isActive: true,
        events: {
          has: event,
        },
      },
    });

    if (webhooks.length === 0) return;

    const payloadStr = JSON.stringify({
      event,
      timestamp: new Date().toISOString(),
      workspaceId,
      data: payload,
    });

    // 2. Dispatch fetch calls in parallel asynchronously
    webhooks.forEach(async (wh) => {
      // Calculate HMAC-SHA256 signature
      const signature = createHmac('sha256', wh.secret || '')
        .update(payloadStr)
        .digest('hex');

      try {
        const response = await fetch(wh.url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-forge-signature': signature,
            'x-forge-event': event,
          },
          body: payloadStr,
          // Set a 6-second timeout limit to prevent hanging background tasks
          signal: (AbortSignal as any).timeout ? (AbortSignal as any).timeout(6000) : undefined,
        });

        const responseText = await response.text();

        await prisma.webhookDelivery.create({
          data: {
            webhookId: wh.id,
            event,
            payload: JSON.parse(payloadStr),
            statusCode: response.status,
            response: responseText.substring(0, 1000), // Cap output response length
            success: response.ok,
            attempts: 1,
          },
        });
      } catch (err: any) {
        await prisma.webhookDelivery.create({
          data: {
            webhookId: wh.id,
            event,
            payload: JSON.parse(payloadStr),
            statusCode: 0,
            response: err.message || 'Connection timeout or network failure.',
            success: false,
            attempts: 1,
          },
        });
      }
    });
  } catch (error) {
    console.error('[Webhooks] Failed to trigger webhooks:', error);
  }
}
