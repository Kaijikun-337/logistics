import { transaction } from "@/lib/access";
import { same } from "@/lib/access";
import { trackingEnabled, processUpdate } from "@/lib/telegram";
export const runtime = "nodejs";
export async function POST(req: Request) {
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET || "";
  if (
    !trackingEnabled() ||
    !same(req.headers.get("x-telegram-bot-api-secret-token") || "", secret)
  )
    return new Response(null, { status: 403 });
  if (!req.headers.get("content-type")?.startsWith("application/json"))
    return new Response(null, { status: 415 });
  if (Number(req.headers.get("content-length")) > 65536)
    return new Response(null, { status: 413 });
  let event: unknown;
  try {
    event = await req.json();
  } catch {
    return new Response(null, { status: 400 });
  }
  try {
    return Response.json(
      await transaction(async (c) => {
        await c.query("SET LOCAL waypoint.bot='on'");
        return processUpdate(c, event, secret);
      }),
    );
  } catch (e) {
    if ((e as { code?: string }).code === "23505") {
      const id = (event as { message?: { chat?: { id?: number } } })?.message
        ?.chat?.id;
      return Response.json({
        method: "sendMessage",
        chat_id: id,
        text: "A truck is already linked. Send /stop first, then reopen the new invitation.",
      });
    }
    // Never log bot updates, invite links or coordinates.
    return new Response(null, { status: 503 });
  }
}
