import { z } from "zod";
import { pricing } from "../gardenPricing";
import { safePath } from "./model";
const text = z.string().max(10000);
const url = z
  .string()
  .max(1000)
  .refine((v) => v === "" || /^https:\/\//.test(v), "Только HTTPS");
const local = safePath;
const bilingual = z.object({ bg: text.default(""), en: text.default("") });
const knownBlocks = [
  "hero",
  "services",
  "calculator",
  "features",
  "gallery",
  "clients",
  "areas",
  "reviews",
  "why",
  "blog",
  "contact",
] as const;
export const blockSchema = z.object({
  id: z
    .string()
    .regex(/^[a-z0-9-]+$/)
    .max(80),
  type: z.enum([...knownBlocks, "text", "image", "cta"]),
  visible: z.boolean(),
  title: bilingual,
  description: bilingual,
  button: bilingual,
  href: local.default(""),
  image: local.default(""),
  background: z
    .enum(["original", "cream", "sage", "forest"])
    .default("original"),
});
export const homepageSchema = z.object({
  blocks: z
    .array(blockSchema)
    .max(50)
    .refine(
      (items) => new Set(items.map((i) => i.id)).size === items.length,
      "Повторяющийся блок",
    ),
});
export type Homepage = z.infer<typeof homepageSchema>;
export const defaultHomepage: Homepage = {
  blocks: knownBlocks.map((id) => ({
    id,
    type: id,
    visible: true,
    title: { bg: "", en: "" },
    description: { bg: "", en: "" },
    button: { bg: "", en: "" },
    href: "",
    image: "",
    background: "original",
  })),
};
// Preserve exact tariff shape, including every existing numeric leaf and range.
function tariffSchema(value: unknown, path: string[] = []): z.ZodType {
  if (typeof value === "number")
    return z
      .number()
      .finite()
      .min(0)
      .max(path.at(-1) === "percent" ? 100 : 1000000);
  if (typeof value === "string") return z.string().max(3000);
  if (Array.isArray(value)) {
    if (value.length === 2 && value.every((v) => typeof v === "number"))
      return z
        .tuple([
          z.number().finite().min(0).max(1000000),
          z.number().finite().min(0).max(1000000),
        ])
        .refine(([a, b]) => a <= b, "Минимум больше максимума");
    return z.array(z.string().max(150)).max(100);
  }
  const shape: Record<string, z.ZodType> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>))
    shape[k] = tariffSchema(v, [...path, k]);
  return z.object(shape).strict();
}
export const calculatorSchema = tariffSchema(pricing).superRefine(
  (data, ctx) => {
    const p = data as typeof pricing;
    if (p.currency !== "EUR")
      ctx.addIssue({
        code: "custom",
        message: "Валюта расчёта должна оставаться EUR",
      });
    if (
      !["included", "excluded", "not-applicable", "unconfirmed"].includes(
        p.vat.status,
      )
    )
      ctx.addIssue({ code: "custom", message: "Неверный режим ДДС" });
    if (
      p.discount.appliesTo.some((s) => !pricing.discount.appliesTo.includes(s))
    )
      ctx.addIssue({ code: "custom", message: "Неизвестная услуга скидки" });
  },
);
export const contactsSchema = z.object({
  email: z.string().email(),
  phoneDisplay: z.string().min(1).max(60),
  phoneTel: z.string().regex(/^\+[0-9]{6,20}$/),
  address: bilingual,
});
export const socialSchema = z.object({
  facebook: url,
  instagram: url,
  tiktok: url,
  youtube: url,
  whatsapp: url,
});
export const appearanceSchema = z.object({
  logo: local,
  season: z.enum(["auto", "winter", "off"]),
  brand: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  background: z.string().regex(/^#[0-9a-fA-F]{6}$/),
});
export const hoursSchema = z.object({
  days: z
    .array(
      z.object({
        day_bg: z.string().min(1).max(60),
        day_en: z.string().min(1).max(60),
        hours: z.string().max(100),
      }),
    )
    .length(7),
});
const date = z
  .string()
  .refine((v) => v === "" || !Number.isNaN(Date.parse(v)), "Неверная дата");
export const promotionSchema = z
  .object({
    enabled: z.boolean(),
    percent: z.number().min(0).max(100),
    title: bilingual,
    description: bilingual,
    button: bilingual,
    image: local,
    href: local,
    start: date,
    end: date,
    pages: z.array(local).max(100),
  })
  .refine(
    (v) => !v.start || !v.end || Date.parse(v.start) < Date.parse(v.end),
    "Окончание раньше начала",
  );
export const languagesSchema = z.object({
  texts: z
    .record(
      z
        .string()
        .max(150)
        .refine(
          (k) =>
            !k
              .split(".")
              .some((p) =>
                ["__proto__", "constructor", "prototype"].includes(p),
              ),
        ),
      bilingual,
    )
    .refine((v) => Object.keys(v).length <= 1000),
});
export const seoSchema = z.object({
  pages: z
    .array(
      z.object({
        path: local.refine((v) => v.startsWith("/bg") || v.startsWith("/en")),
        title: text,
        description: text,
        image: local,
        ogTitle: text,
        ogDescription: text,
      }),
    )
    .max(500)
    .refine(
      (pages) => new Set(pages.map((p) => p.path)).size === pages.length,
      "Повторяющийся адрес страницы",
    ),
});
export const redirectsSchema = z
  .object({
    rules: z
      .array(
        z.object({
          from: local.refine((p) => /^\/(bg|en)(\/|$)/.test(p)),
          to: local.refine((p) => /^\/(bg|en)(\/|$)/.test(p)),
          permanent: z.boolean(),
        }),
      )
      .max(200),
  })
  .refine(
    (v) => new Set(v.rules.map((r) => r.from)).size === v.rules.length,
    "Повторяющийся адрес",
  )
  .refine((v) => !v.rules.some((r) => r.from === r.to), "Адреса совпадают")
  .refine((v) => {
    const map = new Map(v.rules.map((r) => [r.from, r.to]));
    return v.rules.every((r) => {
      const seen = new Set<string>();
      let p: string | undefined = r.from;
      while (p && map.has(p)) {
        if (seen.has(p)) return false;
        seen.add(p);
        p = map.get(p);
      }
      return true;
    });
  }, "Цикл переадресаций");
export const configSchemas = {
  homepage: homepageSchema,
  calculator: calculatorSchema,
  contacts: contactsSchema,
  social: socialSchema,
  appearance: appearanceSchema,
  languages: languagesSchema,
  promotions: promotionSchema,
  hours: hoursSchema,
  seo: seoSchema,
  redirects: redirectsSchema,
} as const;
export const configKey = z.enum([
  "homepage",
  "calculator",
  "contacts",
  "social",
  "appearance",
  "languages",
  "promotions",
  "hours",
  "seo",
  "redirects",
]);
export type ConfigKey = z.infer<typeof configKey>;
export function validateConfiguration(key: ConfigKey, value: unknown) {
  return configSchemas[key].parse(value);
}
export function activePromotion(
  p: z.infer<typeof promotionSchema>,
  path: string,
  now = Date.now(),
) {
  return (
    p.enabled &&
    (!p.start || now >= Date.parse(p.start)) &&
    (!p.end || now < Date.parse(p.end)) &&
    (!p.pages.length || p.pages.includes(path))
  );
}
export function csvCell(value: unknown) {
  const raw = String(value ?? "");
  return (
    '"' +
    (/^[=+\-@\t\r\n]/.test(raw) ? "'" + raw : raw).replaceAll('"', '""') +
    '"'
  );
}
