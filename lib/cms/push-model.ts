import { z } from "zod";
// Never permit an arbitrary user-supplied URL to become a server-side request.
// Only the supported browser push gateways below can be delivery targets.
export function allowedPushEndpoint(value: string) {
  try {
    const u = new URL(value);
    const h = u.hostname.toLowerCase();
    return (
      u.protocol === "https:" &&
      !u.username &&
      !u.password &&
      !u.port &&
      !u.hash &&
      (h === "fcm.googleapis.com" ||
        h === "updates.push.services.mozilla.com" ||
        h === "web.push.apple.com" ||
        h === "wns.windows.com" ||
        h.endsWith(".notify.windows.com"))
    );
  } catch {
    return false;
  }
}
export const pushSubscriptionSchema = z.object({
  endpoint: z
    .string()
    .min(20)
    .max(2048)
    .refine(allowedPushEndpoint, "Неподдерживаемый push-сервис браузера"),
  keys: z.object({
    p256dh: z
      .string()
      .regex(/^[a-zA-Z0-9_-]+$/)
      .min(40)
      .max(200),
    auth: z
      .string()
      .regex(/^[a-zA-Z0-9_-]+$/)
      .min(10)
      .max(100),
  }),
});
