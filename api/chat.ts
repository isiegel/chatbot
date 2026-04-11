import Anthropic from '@anthropic-ai/sdk';

// Change this to any Claude model you want to use.
// See: https://docs.anthropic.com/en/docs/about-claude/models
const MODEL = 'claude-opus-4-5';

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

export function OPTIONS(): Response {
  return new Response(null, { status: 204 });
}

export async function POST(req: Request): Promise<Response> {
  // Guard: ensure API key is configured on the server
  if (!process.env.ANTHROPIC_API_KEY) {
    return new Response(
      JSON.stringify({ error: 'ANTHROPIC_API_KEY is not configured on the server.' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } },
    );
  }

  // Parse and validate the request body
  let messages: Array<{ role: 'user' | 'assistant'; content: string }>;
  try {
    const body = await req.json();
    messages = body.messages;

    if (!Array.isArray(messages) || messages.length === 0) {
      throw new Error('messages must be a non-empty array');
    }

    for (const m of messages) {
      if (!m.role || !m.content || typeof m.content !== 'string') {
        throw new Error('Each message must have a role and string content');
      }
    }
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : 'Invalid request body' }),
      { status: 400, headers: { 'Content-Type': 'application/json' } },
    );
  }

  try {
    // Open a streaming request to Anthropic
    const anthropicStream = await anthropic.messages.create({
      model: MODEL,
      max_tokens: 2048,
      messages,
      stream: true,
    });

    // Pipe Anthropic text deltas straight to the client as a plain text stream
    const readable = new ReadableStream({
      async start(controller) {
        const encoder = new TextEncoder();
        try {
          for await (const event of anthropicStream) {
            if (
              event.type === 'content_block_delta' &&
              event.delta.type === 'text_delta'
            ) {
              controller.enqueue(encoder.encode(event.delta.text));
            }
          }
        } catch (err) {
          controller.error(err);
        } finally {
          controller.close();
        }
      },
    });

    return new Response(readable, {
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        // Prevent any proxy/CDN from buffering the stream
        'Cache-Control': 'no-cache, no-store',
        'X-Accel-Buffering': 'no',
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'An unexpected error occurred';
    return new Response(
      JSON.stringify({ error: message }),
      { status: 500, headers: { 'Content-Type': 'application/json' } },
    );
  }
}

export function GET(): Response {
  return new Response('Method not allowed', { status: 405 });
}
