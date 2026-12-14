import "server-only";
import { sendNotification } from "web-push";
import { systemClient } from "./server";
import { allowedPushEndpoint } from "./push-model";
export function pushConfigured() {
  return Boolean(
    process.env.ADMIN_PUSH_PUBLIC_KEY &&
    process.env.ADMIN_PUSH_PRIVATE_KEY &&
    /^mailto:[^\s@]+@[^\s@]+$/.test(process.env.ADMIN_PUSH_SUBJECT || ""),
  );
}
export async function deliverInquiryPush() {
  if (!pushConfigured()) return;
  try {
    const db = systemClient();
    const targets = await db.rpc("cms_active_push_targets");
    if (targets.error) {
      console.error("Admin push storage unavailable");
      return;
    }
    // Limit per-run fanout to owner devices, keeping notification work bounded.
    const devices = (
      targets.data as {
        id: string;
        endpoint: string;
        p256dh: string;
        auth: string;
      }[]
    ).slice(0, 50);
    await Promise.allSettled(
      devices.map(async (device) => {
        if (!allowedPushEndpoint(device.endpoint)) return;
        try {
          await sendNotification(
            {
              endpoint: device.endpoint,
              keys: { p256dh: device.p256dh, auth: device.auth },
            },
            JSON.stringify({ type: "inquiry" }),
            {
              TTL: 3600,
              timeout: 10000,
              vapidDetails: {
                subject: process.env.ADMIN_PUSH_SUBJECT!,
                publicKey: process.env.ADMIN_PUSH_PUBLIC_KEY!,
                privateKey: process.env.ADMIN_PUSH_PRIVATE_KEY!,
              },
            },
          );
        } catch (error) {
          const status =
            error && typeof error === "object" && "statusCode" in error
              ? Number(error.statusCode)
              : 0;
          if (status === 404 || status === 410) {
            await db
              .from("cms_push_subscriptions")
              .delete()
              .eq("id", device.id);
          } else console.error("Admin push delivery unavailable");
        }
      }),
    );
  } catch {
    console.error("Admin push unavailable");
  }
}
