import { NextRequest } from 'next/server';
import { loadConfig } from '@/lib/config-store';
import { runSearch } from '@/lib/naver-api';
import type { SearchParams, ProgressEvt } from '@/lib/types';

export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  const params = (await request.json()) as SearchParams;
  const cfg = loadConfig();

  const encoder = new TextEncoder();
  let cancelled = false;

  const stream = new ReadableStream({
    async start(controller) {
      function send(eventName: string, data: unknown) {
        if (cancelled) return;
        try {
          controller.enqueue(
            encoder.encode(`event: ${eventName}\ndata: ${JSON.stringify(data)}\n\n`)
          );
        } catch { cancelled = true; }
      }

      try {
        await runSearch(
          params,
          cfg,
          (evt: ProgressEvt) => send('progress', evt),
          () => cancelled,
        );
        send('done', { message: 'complete' });
      } catch (err: unknown) {
        send('error', { message: (err as Error).message });
      } finally {
        if (!cancelled) {
          try { controller.close(); } catch { /* ignore */ }
        }
      }
    },
    cancel() {
      cancelled = true;
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
      'X-Accel-Buffering': 'no',
    },
  });
}
