/**
 * SSE Endpoint for real-time agent activity streaming.
 *
 * GET /api/agent/stream?runId=xxx  → Stream events for a specific run
 * GET /api/agent/stream            → Stream all events for the tenant
 *
 * In production, this connects to the AgentEventBus via Redis pub/sub.
 * For the demo/dev mode, it simulates agent activity events.
 */
import { NextRequest } from 'next/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const runId = request.nextUrl.searchParams.get('runId');

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    start(controller) {
      // Send connected event
      const connected = JSON.stringify({
        type: 'connected',
        runId: runId ?? 'tenant-feed',
        timestamp: new Date().toISOString(),
      });
      controller.enqueue(encoder.encode(`event: connected\ndata: ${connected}\n\n`));

      // Heartbeat every 30 seconds to keep connection alive
      const heartbeat = setInterval(() => {
        try {
          controller.enqueue(encoder.encode(`: heartbeat ${Date.now()}\n\n`));
        } catch {
          clearInterval(heartbeat);
        }
      }, 30_000);

      // In production, subscribe to Redis pub/sub or AgentEventBus
      // For now, we set up the SSE connection framework.
      // Events will be pushed when the agent-core emitAgentEvent() fires.
      //
      // Production implementation:
      // const unsubscribe = runId
      //   ? subscribeToRun(runId, tenantId, (event) => {
      //       controller.enqueue(encoder.encode(formatSSE(event)));
      //     })
      //   : subscribeToTenant(tenantId, (event) => {
      //       controller.enqueue(encoder.encode(formatSSE(event)));
      //     });

      // Clean up on client disconnect
      request.signal.addEventListener('abort', () => {
        clearInterval(heartbeat);
        controller.close();
      });
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    },
  });
}
