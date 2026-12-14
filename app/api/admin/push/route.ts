import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin, checkOrigin } from "@/lib/cms/server";
import { pushConfigured } from "@/lib/cms/push";
import { pushSubscriptionSchema } from "@/lib/cms/push-model";
export const dynamic = "force-dynamic";
function fail(error: unknown) {
  const msg = error instanceof Error ? error.message : "";
  const status =
    msg === "UNAUTHORIZED"
      ? 401
      : msg === "FORBIDDEN" || msg === "INVALID_ORIGIN"
        ? 403
        : error instanceof z.ZodError || error instanceof SyntaxError
          ? 400
          : 503;
  return NextResponse.json(
    {
      error:
        status === 401
          ? "Войдите в систему"
          : status === 403
            ? "Доступ запрещён"
            : status === 400
              ? "Некорректная подписка браузера"
              : "Push пока не настроен владельцем сайта",
    },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}
export async function GET() {
  try {
    const { db } = await requireAdmin();
    if (!pushConfigured())
      return NextResponse.json(
        { ready: false, reason: "setup_required" },
        { headers: { "Cache-Control": "no-store" } },
      );
    const r = await db.from("cms_push_subscriptions").select("id").limit(1);
    if (r.error)
      return NextResponse.json(
        { ready: false, reason: "migration_required" },
        { headers: { "Cache-Control": "no-store" } },
      );
    return NextResponse.json(
      { ready: true, publicKey: process.env.ADMIN_PUSH_PUBLIC_KEY },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (e) {
    return fail(e);
  }
}
export async function POST(request: Request) {
  try {
    checkOrigin(request);
    const { db, user } = await requireAdmin();
    const raw = await request.text();
    if (raw.length > 8192)
      return NextResponse.json(
        { error: "Слишком большой запрос" },
        { status: 413 },
      );
    const input = z
      .object({
        action: z.enum(["subscribe", "unsubscribe", "status"]),
        subscription: pushSubscriptionSchema.optional(),
        endpoint: z.string().max(2048).optional(),
      })
      .parse(JSON.parse(raw));
    if (input.action === "status") {
      if (!input.endpoint) throw new Error("FORBIDDEN");
      const r = await db
        .from("cms_push_subscriptions")
        .select("id")
        .eq("endpoint", input.endpoint)
        .eq("user_id", user.id)
        .maybeSingle();
      if (r.error) throw r.error;
      return NextResponse.json({ subscribed: Boolean(r.data) });
    }
    if (input.action === "unsubscribe") {
      if (!input.endpoint) throw new Error("FORBIDDEN");
      const r = await db
        .from("cms_push_subscriptions")
        .delete()
        .eq("user_id", user.id)
        .eq("endpoint", input.endpoint);
      if (r.error) throw r.error;
      return NextResponse.json({ ok: true });
    }
    if (!pushConfigured() || !input.subscription) throw new Error("FORBIDDEN");
    const subscription = input.subscription;
    const existing = await db
      .from("cms_push_subscriptions")
      .select("id,endpoint")
      .eq("user_id", user.id);
    if (existing.error) throw existing.error;
    if (
      existing.data.length >= 20 &&
      !existing.data.some((d) => d.endpoint === subscription.endpoint)
    )
      return NextResponse.json(
        { error: "Достигнут лимит 20 устройств администратора" },
        { status: 400 },
      );
    const duplicate = await db
      .from("cms_push_subscriptions")
      .select("id")
      .eq("endpoint", subscription.endpoint)
      .eq("user_id", user.id)
      .maybeSingle();
    if (duplicate.error) throw duplicate.error;
    if (!duplicate.data) {
      const r = await db.from("cms_push_subscriptions").insert({
        user_id: user.id,
        endpoint: subscription.endpoint,
        ...subscription.keys,
      });
      if (r.error) throw r.error;
    }
    return NextResponse.json({ ok: true });
  } catch (e) {
    return fail(e);
  }
}
