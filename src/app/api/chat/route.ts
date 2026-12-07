import { ChatRequestSchema, type Chunk } from "@/agent/protocol";
import { delayFor, planResponse } from "@/agent/mock-agent";

/**
 * POST /api/chat
 * モックエージェントの応答を NDJSON（1行1チャンク）でストリーミングする。
 * `?speed=2` で再生速度を変更できる（0 でウェイトなし）。
 */
export async function POST(request: Request) {
  const parsed = ChatRequestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  const speedParam = Number(new URL(request.url).searchParams.get("speed") ?? "1");
  const speed = Number.isFinite(speedParam) && speedParam >= 0 ? speedParam : 1;

  const { chunks } = planResponse(parsed.data);
  const encoder = new TextEncoder();
  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (c: Chunk) => controller.enqueue(encoder.encode(`${JSON.stringify(c)}\n`));
      try {
        for (const chunk of chunks) {
          if (request.signal.aborted) break;
          if (speed > 0) await sleep(delayFor(chunk, speed));
          send(chunk);
        }
      } catch (e) {
        send({ type: "error", message: e instanceof Error ? e.message : "unknown error" });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      "X-Accel-Buffering": "no",
    },
  });
}
