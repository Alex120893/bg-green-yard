import { recordAdminEvent } from "@/lib/cms/audit";
import { configKey, validateConfiguration } from "@/lib/cms/management-model";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin, sessionClient, checkOrigin } from "@/lib/cms/server";
import { documentSchema, mediaSchema, uuid } from "@/lib/cms/model";
import { seedCms } from "@/lib/cms/seed";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const tables = {
  media: "cms_media",
  documents: "cms_documents",
  categories: "cms_categories",
  inquiries: "cms_inquiries",
} as const;
function fail(e: unknown) {
  const msg = e instanceof Error ? e.message : "";
  const status =
    msg === "UNAUTHORIZED"
      ? 401
      : msg === "FORBIDDEN" || msg === "INVALID_ORIGIN"
        ? 403
        : e instanceof z.ZodError || e instanceof SyntaxError
          ? 400
          : 500;
  return NextResponse.json(
    {
      error:
        status === 401
          ? "Войдите в систему"
          : status === 403
            ? "Доступ запрещён"
            : e instanceof z.ZodError
              ? e.issues
                  .map((i) => `${i.path.join(".")}: ${i.message}`)
                  .join("; ")
              : "Операция не выполнена. Проверьте подключение и повторите.",
    },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ action: string }> },
) {
  try {
    const { db, user } = await requireAdmin();
    const { action } = await params;
    if (action === "session")
      return NextResponse.json(
        { email: user.email },
        { headers: { "Cache-Control": "no-store" } },
      );
    if (action === "data" || action === "backup") {
      const result: Record<string, unknown> = {};
      const exportTables =
        action === "backup"
          ? {
              ...tables,
              configurations: "cms_configurations",
              albums: "cms_albums",
              memberships: "cms_album_media",
              comments: "cms_inquiry_comments",
              versions: "cms_versions",
              audit: "cms_audit_log",
            }
          : tables;
      for (const [key, table] of Object.entries(exportTables)) {
        const rows: Record<string, unknown>[] = [];
        for (let start = 0; ; start += 500) {
          const r = await db
            .from(table)
            .select("*")
            .range(start, start + 499)
            .order(
              [
                "inquiries",
                "comments",
                "versions",
                "audit",
                "configurations",
              ].includes(key)
                ? "created_at"
                : "sort_order",
              {
                ascending: ![
                  "inquiries",
                  "comments",
                  "versions",
                  "audit",
                ].includes(key),
              },
            );
          if (r.error) throw r.error;
          rows.push(...r.data);
          if (r.data.length < 500) break;
        }
        result[key] =
          action === "data" && ["media", "documents"].includes(key)
            ? rows.filter((r) => !r.deleted_at)
            : rows;
      }
      if (action === "backup") await recordAdminEvent(user.id, "backup_export");
      return NextResponse.json(
        action === "backup"
          ? { version: 1, exportedAt: new Date().toISOString(), ...result }
          : result,
        {
          headers: {
            "Cache-Control": "no-store",
            ...(action === "backup"
              ? {
                  "Content-Disposition":
                    'attachment; filename="bg-green-yard-cms-backup.json"',
                }
              : {}),
          },
        },
      );
    }
    throw new Error("FORBIDDEN");
  } catch (e) {
    return fail(e);
  }
}
export async function POST(
  request: Request,
  { params }: { params: Promise<{ action: string }> },
) {
  try {
    checkOrigin(request);
    const { action } = await params;
    if (Number(request.headers.get("content-length") || 0) > 2000000)
      return NextResponse.json(
        { error: "Запрос слишком большой" },
        { status: 413 },
      );
    const raw = await request.text();
    if (raw.length > 2000000)
      return NextResponse.json(
        { error: "Запрос слишком большой" },
        { status: 413 },
      );
    const body = JSON.parse(raw || "{}");
    if (action === "login") {
      const input = z
        .object({
          email: z.string().email().max(254),
          password: z.string().min(1).max(200),
        })
        .parse(body);
      const db = await sessionClient();
      const r = await db.auth.signInWithPassword(input);
      if (r.error)
        return NextResponse.json(
          { error: "Неверные данные или превышен лимит попыток" },
          { status: 401 },
        );
      const admin = await db.rpc("cms_is_admin");
      if (admin.error || admin.data !== true) {
        await db.auth.signOut();
        return NextResponse.json(
          { error: "Нет прав администратора" },
          { status: 403 },
        );
      }
      if (r.data.user) await recordAdminEvent(r.data.user.id, "sign_in");
      return NextResponse.json({ ok: true });
    }
    const { db, user } = await requireAdmin();
    if (action === "logout") {
      await recordAdminEvent(user.id, "sign_out");
      // Global signout also stops registered background notifications.
      await db.from("cms_push_subscriptions").delete().eq("user_id", user.id);
      const r = await db.auth.signOut({ scope: "global" });
      if (r.error) throw r.error;
      return NextResponse.json({ ok: true });
    }
    if (action === "password") {
      const input = z
        .object({
          current: z.string().min(1),
          password: z
            .string()
            .min(12)
            .max(200)
            .regex(/[a-zA-Z]/)
            .regex(/[0-9]/),
        })
        .parse(body);
      const u = await db.auth.getUser();
      const reauth = await db.auth.signInWithPassword({
        email: u.data.user!.email!,
        password: input.current,
      });
      if (reauth.error)
        return NextResponse.json(
          { error: "Текущий пароль неверен" },
          { status: 400 },
        );
      const r = await db.auth.updateUser({ password: input.password });
      if (r.error) throw r.error;
      await recordAdminEvent(user.id, "password_changed");
      await db.auth.signOut({ scope: "global" });
      return NextResponse.json({ ok: true, logout: true });
    }
    if (action === "seed") return NextResponse.json(await seedCms());
    if (action === "restore") {
      const categorySchema = z.object({
        id: uuid,
        slug: z
          .string()
          .regex(/^[a-z0-9-]+$/)
          .max(100),
        title_bg: z.string().min(1).max(150),
        title_en: z.string().min(1).max(150),
        sort_order: z.number().int().min(0).max(100000),
      });
      const fileSchema = mediaSchema.extend({
        kind: z.enum(["image", "video"]),
        source_path: z
          .string()
          .regex(/^\/(?!\/)[^\\\s]*$/)
          .max(1000),
        storage_path: z
          .string()
          .regex(/^[a-f0-9-]{36}\.(jpg|png|webp|avif|mp4)$/)
          .nullable(),
        width: z.number().int().positive().max(30000).nullable(),
        height: z.number().int().positive().max(30000).nullable(),
      });
      const inquirySchema = z.object({
        id: uuid,
        name: z.string().min(1).max(120),
        email: z.string().email().max(254),
        phone: z.string().max(40),
        service: z.string().max(300),
        message: z.string().max(20000),
        source: z.enum(["contact", "calculator"]),
        status: z.enum(["new", "in_progress", "completed"]),
        estimate: z.unknown().optional(),
        created_at: z.string().datetime(),
      });
      const input = z
        .object({
          confirm: z.literal(true),
          data: z.object({
            version: z.literal(1),
            categories: z.array(categorySchema).max(1000),
            media: z
              .array(
                fileSchema.extend({
                  deleted_at: z.string().nullable().optional(),
                }),
              )
              .max(5000),
            documents: z
              .array(
                documentSchema.extend({
                  id: uuid,
                  deleted_at: z.string().nullable().optional(),
                }),
              )
              .max(5000),
            inquiries: z.array(inquirySchema).max(10000),
            configurations: z
              .array(
                z
                  .object({
                    id: uuid,
                    key: configKey,
                    draft: z.unknown(),
                    published: z.unknown().nullable(),
                    published_at: z.string().nullable().optional(),
                  })
                  .transform((c) => ({
                    ...c,
                    draft: validateConfiguration(c.key, c.draft),
                    published:
                      c.published === null
                        ? null
                        : validateConfiguration(c.key, c.published),
                  })),
              )
              .max(100)
              .optional(),
            albums: z
              .array(
                z.object({
                  id: uuid,
                  title_bg: z.string().min(1).max(200),
                  title_en: z.string().max(200),
                  sort_order: z.number().int().min(0),
                  deleted_at: z.string().nullable().optional(),
                }),
              )
              .max(1000)
              .optional(),
            memberships: z
              .array(
                z.object({
                  album_id: uuid,
                  media_id: uuid,
                  sort_order: z.number().int().min(0),
                }),
              )
              .max(20000)
              .optional(),
            comments: z
              .array(
                z.object({
                  id: uuid,
                  inquiry_id: uuid,
                  author_id: uuid.nullable(),
                  body: z.string().min(1).max(10000),
                  created_at: z.string().datetime(),
                }),
              )
              .max(10000)
              .optional(),
          }),
        })
        .parse(body);
      // Validate the whole manifest before any writes. Restores merge by ID, never delete current data.
      for (const key of [
        "categories",
        "media",
        "documents",
        "inquiries",
      ] as const) {
        if (!input.data[key].length) continue;
        const rows: Record<string, unknown>[] = input.data[key];
        const r = await db.from(tables[key]).upsert(rows);
        if (r.error) throw r.error;
      }
      for (const [key, table] of Object.entries({
        configurations: "cms_configurations",
        albums: "cms_albums",
        memberships: "cms_album_media",
        comments: "cms_inquiry_comments",
      })) {
        const rows = (input.data as Record<string, unknown>)[key] as
          Record<string, unknown>[] | undefined;
        if (rows?.length) {
          const r = await db.from(table).upsert(rows);
          if (r.error) throw r.error;
        }
      }
      return NextResponse.json({ ok: true });
    }
    if (action === "restore-file") {
      const input = z
        .object({
          path: z
            .string()
            .regex(
              /^[a-f0-9-]{36}\.(?:(?:jpg|png|webp|avif|mp4)|[a-f0-9-]{36}\.poster\.webp)$/,
            ),
        })
        .parse(body);
      const poster = input.path.match(
        /^([a-f0-9-]{36})\.([a-f0-9-]{36})\.poster\.webp$/,
      );
      const query = db.from("cms_media").select("id");
      const exists = poster
        ? await query
            .eq("id", poster[1])
            .eq("poster_path", `/media/${poster[1]}?poster=${poster[2]}`)
            .single()
        : await query.eq("storage_path", input.path).single();
      if (exists.error) throw exists.error;
      const r = await db.storage
        .from("cms-originals")
        .createSignedUploadUrl(input.path, { upsert: true });
      if (r.error) throw r.error;
      return NextResponse.json({ signedUrl: r.data.signedUrl });
    }
    if (action === "document-draft") {
      const row = documentSchema.parse(body.record);
      if (!row.id) {
        const r = await db
          .from("cms_documents")
          .insert({ ...row, published: false })
          .select()
          .single();
        if (r.error) throw r.error;
        return NextResponse.json(r.data);
      }
      const source = await db
        .from("cms_documents")
        .select("id,published,kind")
        .eq("id", row.id)
        .single();
      if (source.error || source.data.kind !== row.kind)
        throw new Error("FORBIDDEN");
      if (!source.data.published) {
        const r = await db
          .from("cms_documents")
          .update({ ...row, published: false })
          .eq("id", row.id)
          .select()
          .single();
        if (r.error) throw r.error;
        return NextResponse.json(r.data);
      }
      // A published record has a private working copy in the existing JSONB
      // content model, not an update to its live body or publication flag.
      const slug = `draft-${row.id}`;
      const existing = await db
        .from("cms_documents")
        .select("id,content_bg")
        .eq("kind", row.kind)
        .eq("slug", slug)
        .maybeSingle();
      if (existing.error) throw existing.error;
      if (existing.data && existing.data.content_bg?.adminDraftOf !== row.id)
        throw new Error("FORBIDDEN");
      const draft = {
        ...row,
        id: existing.data?.id,
        slug,
        published: false,
        content_bg: {
          ...row.content_bg,
          adminDraftOf: row.id,
          adminDraftSlug: row.slug,
        },
      };
      const r = existing.data
        ? await db
            .from("cms_documents")
            .update(draft)
            .eq("id", existing.data.id)
            .select()
            .single()
        : await db.from("cms_documents").insert(draft).select().single();
      if (r.error) throw r.error;
      return NextResponse.json({
        ...r.data,
        id: row.id,
        slug: row.slug,
        content_bg: row.content_bg,
      });
    }
    if (action === "save") {
      const input = z
        .object({
          table: z.enum(["media", "documents", "categories", "inquiries"]),
          record: z.unknown(),
        })
        .parse(body);
      let row: Record<string, unknown>;
      if (input.table === "media") row = mediaSchema.parse(input.record);
      else if (input.table === "documents")
        row = documentSchema.parse(input.record);
      else if (input.table === "categories")
        row = z
          .object({
            id: uuid.optional(),
            slug: z
              .string()
              .regex(/^[a-z0-9-]+$/)
              .max(100),
            title_bg: z.string().min(1).max(150),
            title_en: z.string().min(1).max(150),
            sort_order: z.number().int().min(0).max(100000),
          })
          .parse(input.record);
      else
        row = z
          .object({
            id: uuid,
            status: z.enum(["new", "in_progress", "completed"]),
          })
          .parse(input.record);
      // Publishing a document or a video publishes explicitly selected image assets too.
      // Check cloud existence before exposing an upload; incomplete uploads stay drafts.
      if (row.published) {
        const refs: string[] = [];
        if (input.table === "media") {
          const old = await db
            .from("cms_media")
            .select("storage_path,poster_path")
            .eq("id", row.id)
            .single();
          if (old.error) throw old.error;
          if (old.data.storage_path) {
            const info = await db.storage
              .from("cms-originals")
              .info(old.data.storage_path);
            if (info.error) throw new Error("Upload is incomplete");
          }
          if (typeof row.poster_path === "string") refs.push(row.poster_path);
        }
        if (input.table === "documents")
          for (const key of ["content_bg", "content_en"]) {
            const c = row[key] as { image: string; images: string[] };
            refs.push(c.image, ...c.images);
          }
        for (const ref of refs) {
          const id = ref.match(/^\/media\/([a-f0-9-]{36})$/)?.[1];
          if (!id) continue;
          const m = await db
            .from("cms_media")
            .select("storage_path,kind")
            .eq("id", id)
            .single();
          if (m.error || m.data.kind !== "image")
            throw new Error("Invalid image reference");
          if (m.data.storage_path) {
            const info = await db.storage
              .from("cms-originals")
              .info(m.data.storage_path);
            if (info.error) throw new Error("Upload is incomplete");
          }
          const update = await db
            .from("cms_media")
            .update({ published: true })
            .eq("id", id);
          if (update.error) throw update.error;
        }
      }
      const r = row.id
        ? await db
            .from(tables[input.table])
            .update(row)
            .eq("id", row.id)
            .select()
            .single()
        : await db.from(tables[input.table]).insert(row).select().single();
      if (r.error) throw r.error;
      if (input.table === "documents" && row.published && row.id) {
        const cleanup = await db
          .from("cms_documents")
          .delete()
          .eq("kind", row.kind)
          .eq("slug", `draft-${row.id}`)
          .eq("content_bg->>adminDraftOf", row.id);
        if (cleanup.error) console.error("Private draft cleanup unavailable");
      }
      return NextResponse.json(r.data);
    }
    if (action === "delete") {
      const input = z
        .object({
          table: z.enum(["media", "documents", "categories"]),
          id: uuid,
          confirm: z.literal(true),
        })
        .parse(body);
      // Recoverable trash: keep the row, references and publication state.
      const r =
        input.table === "categories"
          ? await db.from("cms_categories").delete().eq("id", input.id)
          : await db
              .from(tables[input.table])
              .update({ deleted_at: new Date().toISOString() })
              .eq("id", input.id);
      if (r.error) throw r.error;
      if (input.table === "categories")
        await recordAdminEvent(user.id, "category_deleted", input.id);
      return NextResponse.json({ ok: true });
    }
    if (action === "reorder") {
      const input = z
        .object({
          table: z.enum(["media", "documents", "categories"]),
          ids: z.array(uuid).min(1).max(1000),
        })
        .parse(body);
      for (const [i, id] of input.ids.entries()) {
        const r = await db
          .from(tables[input.table])
          .update({ sort_order: i })
          .eq("id", id);
        if (r.error) throw r.error;
      }
      return NextResponse.json({ ok: true });
    }
    if (action === "upload") {
      const input = z
        .object({
          name: z.string().min(1).max(200),
          type: z.enum([
            "image/jpeg",
            "image/png",
            "image/webp",
            "image/avif",
            "video/mp4",
          ]),
          size: z
            .number()
            .int()
            .positive()
            .max(50 * 1024 * 1024),
          width: z.number().int().positive().max(30000).optional(),
          height: z.number().int().positive().max(30000).optional(),
        })
        .parse(body);
      const ext = (
        {
          "image/jpeg": "jpg",
          "image/png": "png",
          "image/webp": "webp",
          "image/avif": "avif",
          "video/mp4": "mp4",
        } as const
      )[input.type];
      const id = crypto.randomUUID();
      const path = `${id}.${ext}`;
      const signed = await db.storage
        .from("cms-originals")
        .createSignedUploadUrl(path);
      if (signed.error) throw signed.error;
      const r = await db
        .from("cms_media")
        .insert({
          id,
          kind: ext === "mp4" ? "video" : "image",
          storage_path: path,
          source_path: `/media/${id}`,
          title_bg: input.name,
          title_en: input.name,
          width: input.width,
          height: input.height,
          published: false,
        })
        .select()
        .single();
      if (r.error) throw r.error;
      const thumbnail =
        ext === "mp4"
          ? null
          : await db.storage
              .from("cms-originals")
              .createSignedUploadUrl(`${id}.thumb.webp`);
      if (thumbnail?.error) throw thumbnail.error;
      return NextResponse.json({
        media: r.data,
        signedUrl: signed.data.signedUrl,
        thumbnailSignedUrl: thumbnail?.data?.signedUrl,
      });
    }
    if (action === "video-poster") {
      const input = z
        .object({
          id: uuid,
          complete: z.boolean().default(false),
          version: uuid.optional(),
        })
        .parse(body);
      const record = await db
        .from("cms_media")
        .select("kind")
        .eq("id", input.id)
        .single();
      if (record.error || record.data.kind !== "video")
        throw new Error("FORBIDDEN");
      if (!input.complete) {
        const version = crypto.randomUUID();
        const path = `${input.id}.${version}.poster.webp`;
        const signed = await db.storage
          .from("cms-originals")
          .createSignedUploadUrl(path);
        if (signed.error) throw signed.error;
        return NextResponse.json({ signedUrl: signed.data.signedUrl, version });
      }
      if (!input.version)
        return NextResponse.json(
          { error: "Отсутствует версия обложки" },
          { status: 400 },
        );
      const path = `${input.id}.${input.version}.poster.webp`;
      const exists = await db.storage.from("cms-originals").info(path);
      if (exists.error) throw exists.error;
      const poster = `/media/${input.id}?poster=${input.version}`;
      const update = await db
        .from("cms_media")
        .update({ poster_path: poster })
        .eq("id", input.id);
      if (update.error) throw update.error;
      return NextResponse.json({ poster });
    }
    if (action === "file") {
      const { id } = z.object({ id: uuid }).parse(body);
      const r = await db
        .from("cms_media")
        .select("storage_path,source_path")
        .eq("id", id)
        .single();
      if (r.error) throw r.error;
      if (!r.data.storage_path)
        return NextResponse.json({ url: r.data.source_path });
      const signed = await db.storage
        .from("cms-originals")
        .createSignedUrl(r.data.storage_path, 300);
      if (signed.error) throw signed.error;
      return NextResponse.json({ url: signed.data.signedUrl });
    }
    throw new Error("FORBIDDEN");
  } catch (e) {
    return fail(e);
  }
}
