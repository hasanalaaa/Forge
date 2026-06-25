import { http, HttpResponse } from 'msw';

// Helper to delay stream resolution
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export const handlers = [
  // Mock OpenAI Chat Completions API
  http.post('https://api.openai.com/v1/chat/completions', async ({ request }) => {
    const body = (await request.json()) as {
      messages?: Array<{ content?: string }>;
      model?: string;
    };
    const messages = body.messages || [];
    const lastMessage = messages[messages.length - 1]?.content || 'Hello!';
    const modelName = body.model || 'gpt-4o';

    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        // Simple token chunks to send back
        const header = `[Mock OpenAI Service - ${modelName}]\n\n`;
        const responseText = `Here is a simulated response to your prompt: "${lastMessage}"\n\nForge is streaming tokens to you in real-time. This demonstrates how multi-model playground interfaces can fetch, render, and trace multiple concurrent endpoints without incurring real API charges.`;
        
        // Send header
        controller.enqueue(encoder.encode(`data: ${JSON.stringify({
          id: 'mock-openai-id',
          object: 'chat.completion.chunk',
          created: Date.now(),
          model: modelName,
          choices: [{ index: 0, delta: { role: 'assistant', content: header }, finish_reason: null }]
        })}\n\n`));
        await sleep(100);

        // Send tokens word-by-word
        const words = responseText.split(' ');
        for (const word of words) {
          const payload = {
            id: 'mock-openai-id',
            object: 'chat.completion.chunk',
            created: Date.now(),
            model: modelName,
            choices: [{ index: 0, delta: { content: word + ' ' }, finish_reason: null }]
          };
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(payload)}\n\n`));
          await sleep(40); // Simulate token delay
        }

        // Send finish state
        controller.enqueue(encoder.encode(`data: ${JSON.stringify({
          id: 'mock-openai-id',
          object: 'chat.completion.chunk',
          created: Date.now(),
          model: modelName,
          choices: [{ index: 0, delta: {}, finish_reason: 'stop' }]
        })}\n\n`));
        
        controller.enqueue(encoder.encode('data: [DONE]\n\n'));
        controller.close();
      },
    });

    return new HttpResponse(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
      },
    });
  }),

  // Mock Anthropic Messages API
  http.post('https://api.anthropic.com/v1/messages', async ({ request }) => {
    const body = (await request.json()) as {
      messages?: Array<{ content?: string }>;
      model?: string;
    };
    const messages = body.messages || [];
    const lastMessage = messages[messages.length - 1]?.content || 'Hello!';
    const modelName = body.model || 'claude-3-5-sonnet-20241022';

    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        const header = `[Mock Anthropic Service - ${modelName}]\n\n`;
        const responseText = `Acknowledged prompt: "${lastMessage}"\n\nThis is a token-by-token stream from the Anthropic Claude provider. In the background, Forge captures this stream, tracks input and output token counts, measures total latency, and logs a comprehensive trace.`;

        // Send message_start event
        controller.enqueue(encoder.encode(`event: message_start\ndata: ${JSON.stringify({
          type: 'message_start',
          message: { id: 'mock-anthropic-id', type: 'message', role: 'assistant', content: [], model: modelName, stop_reason: null, usage: { input_tokens: 35, output_tokens: 0 } }
        })}\n\n`));
        await sleep(100);

        // Send content_block_start event
        controller.enqueue(encoder.encode(`event: content_block_start\ndata: ${JSON.stringify({
          type: 'content_block_start',
          index: 0,
          content_block: { type: 'text', text: '' }
        })}\n\n`));
        await sleep(50);

        // Send header text delta
        controller.enqueue(encoder.encode(`event: content_block_delta\ndata: ${JSON.stringify({
          type: 'content_block_delta',
          index: 0,
          delta: { type: 'text_delta', text: header }
        })}\n\n`));
        await sleep(100);

        // Send words
        const words = responseText.split(' ');
        for (const word of words) {
          const payload = {
            type: 'content_block_delta',
            index: 0,
            delta: { type: 'text_delta', text: word + ' ' }
          };
          controller.enqueue(encoder.encode(`event: content_block_delta\ndata: ${JSON.stringify(payload)}\n\n`));
          await sleep(50);
        }

        // Send content_block_stop
        controller.enqueue(encoder.encode(`event: content_block_stop\ndata: ${JSON.stringify({
          type: 'content_block_stop',
          index: 0
        })}\n\n`));

        // Send message_delta (stop reason and usage)
        controller.enqueue(encoder.encode(`event: message_delta\ndata: ${JSON.stringify({
          type: 'message_delta',
          delta: { stop_reason: 'end_turn', stop_sequence: null },
          usage: { output_tokens: words.length + 10 }
        })}\n\n`));

        // Send message_stop
        controller.enqueue(encoder.encode(`event: message_stop\ndata: ${JSON.stringify({
          type: 'message_stop'
        })}\n\n`));

        controller.close();
      },
    });

    return new HttpResponse(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
      },
    });
  }),
];
