import { NextRequest, NextResponse } from 'next/server';
import { exec as execCb } from 'node:child_process';
import { promisify } from 'node:util';

const exec = promisify(execCb);

/**
 * Bridge between the web app and OpenClaw gateway.
 *
 * OpenClaw doesn't expose a REST API — it uses ACP over WebSocket.
 * This route shells out to `openclaw agent` CLI for message handling,
 * and returns synthetic status responses for polling.
 *
 * Routes:
 *   GET  /api/openclaw/agents/:id/status   → returns agent status
 *   POST /api/openclaw/agents/:id/messages → sends message, returns reply
 */

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> },
) {
  const { path } = await params;

  // /agents/:id/status
  if (path.length === 3 && path[2] === 'status') {
    return NextResponse.json({ status: 'idle' });
  }

  return NextResponse.json({ error: 'Not found' }, { status: 404 });
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> },
) {
  const { path } = await params;

  // /agents/:id/messages
  if (path.length === 3 && path[2] === 'messages') {
    const agentId = path[1] ?? 'main';
    const body = await request.json();
    const message = body.message as string;

    if (!message) {
      return NextResponse.json({ error: 'message is required' }, { status: 400 });
    }

    try {
      // Escape double quotes in the message for shell safety
      const escaped = message.replace(/"/g, '\\"');
      const cmd = `openclaw agent --agent ${agentId} --message "${escaped}" --json`;

      const { stdout } = await exec(cmd, {
        timeout: 120_000,
        env: { ...process.env },
        shell: process.platform === 'win32' ? 'cmd.exe' : '/bin/sh',
      });

      // Extract the reply text from the JSON output
      let replyText = '';

      // Try to find "text" field in the output
      const textMatch = stdout.match(/"text"\s*:\s*"((?:[^"\\]|\\.)*)"/);
      if (textMatch) {
        replyText = textMatch[1]?.replace(/\\n/g, '\n').replace(/\\"/g, '"') ?? '';
      }

      return NextResponse.json({
        messageId: crypto.randomUUID(),
        response: replyText || 'Agent processed your message.',
        status: { status: 'idle' },
      });
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Unknown error';
      console.error('[openclaw-bridge] Agent error:', errorMsg);
      return NextResponse.json({
        messageId: crypto.randomUUID(),
        response: `Agent error: ${errorMsg}`,
        status: { status: 'error' },
      }, { status: 502 });
    }
  }

  return NextResponse.json({ error: 'Not found' }, { status: 404 });
}
