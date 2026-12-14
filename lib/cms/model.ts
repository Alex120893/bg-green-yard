import { z } from "zod";
export const uuid = z.string().uuid();
export const safePath = z
  .string()
  .max(1000)
  .refine(
    (v) => v === "" || /^\/(?!\/)[^\\\s]*$/.test(v),
    "Use a local site path",
  );
const webUrl = z
  .string()
  .url()
  .refine((v) => v.startsWith("https://"), "Use HTTPS");
export const contentSchema = z.object({
  // Internal link for private editor drafts; never an administrator privilege.
  adminDraftOf: uuid.optional(),
  adminDraftSlug: z
    .string()
    .regex(/^[a-z0-9_-]+$/)
    .max(150)
    .optional(),
  title: z.string().max(300).default(""),
  description: z.string().max(2000).default(""),
  body: z.array(z.string().max(20000)).max(100).default([]),
  features: z.array(z.string().max(500)).max(30).default([]),
  image: safePath.default(""),
  imageAlt: z.string().max(500).default(""),
  images: z.array(safePath).max(50).default([]),
  video: safePath.default(""),
  href: safePath.default(""),
  subtitle: z.string().max(500).default(""),
  contact: z
    .object({
      email: z.string().email(),
      phoneDisplay: z.string().max(50),
      phoneTel: z.string().regex(/^\+[0-9]{6,20}$/),
      facebook: webUrl,
      instagram: webUrl,
      tiktok: webUrl,
      youtube: webUrl,
    })
    .optional(),
  texts: z.record(z.string().max(150), z.string().max(10000)).optional(),
});
export type Content = z.infer<typeof contentSchema>;
export const documentSchema = z.object({
  id: uuid.optional(),
  kind: z.enum(["post", "service", "banner", "settings", "translation"]),
  slug: z
    .string()
    .regex(/^[a-z0-9_-]+$/)
    .max(150),
  content_bg: contentSchema,
  content_en: contentSchema,
  seo_title_bg: z.string().max(300).default(""),
  seo_title_en: z.string().max(300).default(""),
  seo_description_bg: z.string().max(1000).default(""),
  seo_description_en: z.string().max(1000).default(""),
  cover_media_id: uuid.nullable().default(null),
  published: z.boolean(),
  sort_order: z.number().int().min(0).max(100000),
});
export type CmsDocument = z.infer<typeof documentSchema> & {
  id: string;
  deleted_at?: string | null;
  created_at?: string;
  updated_at?: string;
};
export const mediaSchema = z.object({
  id: uuid,
  title_bg: z.string().max(300),
  title_en: z.string().max(300),
  description_bg: z.string().max(3000),
  description_en: z.string().max(3000),
  category_id: uuid.nullable(),
  published: z.boolean(),
  featured_home: z.boolean(),
  sort_order: z.number().int().min(0).max(100000),
  alt_bg: z.string().max(1000).default(""),
  alt_en: z.string().max(1000).default(""),
  poster_path: safePath.nullable().default(null),
});
export type CmsMedia = z.infer<typeof mediaSchema> & {
  kind: "image" | "video";
  source_path: string;
  storage_path: string | null;
  width: number | null;
  height: number | null;
  deleted_at?: string | null;
  created_at?: string;
};
export type Category = {
  id: string;
  slug: string;
  title_bg: string;
  title_en: string;
  sort_order: number;
};
