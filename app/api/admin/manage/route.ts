import { recordAdminEvent } from "@/lib/cms/audit";
import { googleReports, reportRange } from "@/lib/cms/google-reports";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin, checkOrigin, systemClient } from "@/lib/cms/server";
import { uuid, documentSchema, mediaSchema } from "@/lib/cms/model";
import {
  configKey,
  validateConfiguration,
  csvCell,
} from "@/lib/cms/management-model";
export const dynamic = "force-dynamic";
const entity = z.enum([
  "cms_documents",
  "cms_media",
  "cms_albums",
  "cms_configurations",
]);
function error(e: unknown) {
  const message = e instanceof Error ? e.message : "";
  const status =
    message === "UNAUTHORIZED"
      ? 401
      : ["FORBIDDEN", "INVALID_ORIGIN"].includes(message)
        ? 403
        : message === "CONFLICT"
          ? 409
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
            : status === 409
              ? "Запись изменена в другом окне. Обновите данные."
              : e instanceof z.ZodError
                ? e.issues.map((i) => i.message).join("; ")
                : "Операция не выполнена. Проверьте подключение и настройки выбранного сервиса.",
    },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}
export async function GET(request: Request) {
  try {
    const { db, user } = await requireAdmin();
    const url = new URL(request.url);
    const action = url.searchParams.get("action") || "data";
    if (action === "statistics") {
      const range = reportRange.parse({
        start: url.searchParams.get("start"),
        end: url.searchParams.get("end"),
      });
      return NextResponse.json(await googleReports(range.start, range.end), {
        headers: { "Cache-Control": "no-store" },
      });
    }
    if (action === "csv") {
      const rows = [];
      for (let start = 0; ; start += 500) {
        const r = await db
          .from("cms_inquiries")
          .select("*")
          .order("created_at", { ascending: false })
          .range(start, start + 499);
        if (r.error) throw r.error;
        rows.push(...r.data);
        if (r.data.length < 500) break;
      }
      const cols = [
        "name",
        "phone",
        "email",
        "service",
        "source",
        "status",
        "created_at",
        "message",
      ];
      const csv =
        "\uFEFF" +
        [
          cols.map(csvCell).join(","),
          ...rows.map((r) => cols.map((k) => csvCell(r[k])).join(",")),
        ].join("\r\n");
      await recordAdminEvent(user.id, "inquiry_csv_export");
      return new NextResponse(csv, {
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": 'attachment; filename="inquiries.csv"',
          "Cache-Control": "no-store",
        },
      });
    }
    if (action === "storage") {
      const client = systemClient();
      const objects = [];
      for (let offset = 0; ; offset += 100) {
        const r = await client.storage
          .from("cms-originals")
          .list("", { limit: 100, offset });
        if (r.error) throw r.error;
        objects.push(...r.data);
        if (r.data.length < 100) break;
      }
      return NextResponse.json(
        {
          objects: objects.length,
          bytes: objects.reduce((n, o) => n + Number(o.metadata?.size || 0), 0),
          maxFileBytes: 50 * 1024 * 1024,
        },
        { headers: { "Cache-Control": "no-store" } },
      );
    }
    if (action === "inquiry-history") {
      const id = uuid.parse(url.searchParams.get("id"));
      const [comments, history] = await Promise.all([
        db
          .from("cms_inquiry_comments")
          .select("*")
          .eq("inquiry_id", id)
          .order("created_at"),
        db
          .from("cms_audit_log")
          .select("id,previous_status,next_status,created_at")
          .eq("entity_table", "cms_inquiries")
          .eq("entity_id", id)
          .order("created_at"),
      ]);
      if (comments.error || history.error) throw new Error();
      return NextResponse.json(
        { comments: comments.data, history: history.data },
        { headers: { "Cache-Control": "no-store" } },
      );
    }
    if (action === "history") {
      const kind = z
        .enum(["versions", "audit"])
        .parse(url.searchParams.get("kind"));
      const offset = z.coerce
        .number()
        .int()
        .min(0)
        .max(1000000)
        .parse(url.searchParams.get("offset") || 0);
      const r = await db
        .from(kind === "versions" ? "cms_versions" : "cms_audit_log")
        .select("*")
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .range(offset, offset + 99);
      if (r.error) throw r.error;
      const rows =
        kind === "versions"
          ? r.data.map((v) => ({
              ...v,
              snapshot: {
                slug: v.snapshot.slug,
                key: v.snapshot.key,
                title_bg: v.snapshot.title_bg,
                content_bg: { title: v.snapshot.content_bg?.title },
              },
            }))
          : r.data;
      return NextResponse.json(
        { rows, hasMore: r.data.length === 100 },
        { headers: { "Cache-Control": "no-store" } },
      );
    }
    const result: Record<string, unknown> = {};
    const tables = {
      configurations: "cms_configurations",
      albums: "cms_albums",
      memberships: "cms_album_media",
      comments: "cms_inquiry_comments",
      versions: "cms_versions",
      audit: "cms_audit_log",
    };
    for (const [key, table] of Object.entries(tables)) {
      const rows = [];
      const chronological = ["comments", "versions", "audit"].includes(key);
      for (let start = 0; ; start += 500) {
        const r = await db
          .from(table)
          .select("*")
          .order(
            chronological
              ? "created_at"
              : key === "memberships"
                ? "sort_order"
                : "id",
            { ascending: !chronological },
          )
          .range(
            start,
            ["versions", "audit"].includes(key) ? start + 99 : start + 499,
          );
        if (r.error) throw r.error;
        rows.push(...r.data);
        if (["versions", "audit"].includes(key) || r.data.length < 500) break;
      }
      result[key] =
        key === "versions"
          ? rows.map((v) => ({
              ...v,
              snapshot: {
                slug: v.snapshot.slug,
                key: v.snapshot.key,
                title_bg: v.snapshot.title_bg,
                content_bg: { title: v.snapshot.content_bg?.title },
              },
            }))
          : rows;
    }
    const [trashMedia, trashDocs] = await Promise.all([
      db.from("cms_media").select("*").not("deleted_at", "is", null),
      db.from("cms_documents").select("*").not("deleted_at", "is", null),
    ]);
    if (trashMedia.error || trashDocs.error) throw new Error();
    result.trashMedia = trashMedia.data;
    result.trashDocuments = trashDocs.data;
    return NextResponse.json(result, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (e) {
    return error(e);
  }
}
export async function POST(request: Request) {
  try {
    checkOrigin(request);
    const { db, user } = await requireAdmin();
    const raw = await request.text();
    if (raw.length > 2_000_000)
      return NextResponse.json(
        { error: "Слишком большой запрос" },
        { status: 413 },
      );
    const body = JSON.parse(raw);
    const action = z.string().parse(body.action);
    if (action === "configuration") {
      const input = z
        .object({
          key: configKey,
          revision: z.number().int().positive().nullable(),
          value: z.unknown(),
          publish: z.boolean().default(false),
        })
        .parse(body);
      const value = validateConfiguration(input.key, input.value);
      const old = await db
        .from("cms_configurations")
        .select("*")
        .eq("key", input.key)
        .maybeSingle();
      if (old.error) throw old.error;
      if (
        old.data?.revision !== input.revision &&
        !(old.data === null && input.revision === null)
      )
        throw new Error("CONFLICT");
      if (input.publish) {
        const refs = new Set<string>();
        const collect = (v: unknown) => {
          if (typeof v === "string") {
            const id = v.match(/^\/media\/([a-f0-9-]{36})$/)?.[1];
            if (id) refs.add(id);
          } else if (v && typeof v === "object")
            Object.values(v).forEach(collect);
        };
        collect(value);
        for (const id of refs) {
          const m = await db
            .from("cms_media")
            .select("storage_path,deleted_at")
            .eq("id", id)
            .single();
          if (m.error || m.data.deleted_at) throw new Error("FORBIDDEN");
          if (m.data.storage_path) {
            const info = await db.storage
              .from("cms-originals")
              .info(m.data.storage_path);
            if (info.error) throw info.error;
          }
          const update = await db
            .from("cms_media")
            .update({ published: true })
            .eq("id", id);
          if (update.error) throw update.error;
        }
      }
      const row = {
        key: input.key,
        draft: value,
        updated_by: user.id,
        ...(input.publish
          ? { published: value, published_at: new Date().toISOString() }
          : {}),
      };
      const r = old.data
        ? await db
            .from("cms_configurations")
            .update(row)
            .eq("id", old.data.id)
            .eq("revision", input.revision)
            .select()
            .maybeSingle()
        : await db.from("cms_configurations").insert(row).select().single();
      if (r.error) throw r.error;
      if (!r.data) throw new Error("CONFLICT");
      return NextResponse.json(r.data);
    }
    if (action === "comment") {
      const input = z
        .object({ inquiryId: uuid, body: z.string().trim().min(1).max(10000) })
        .parse(body);
      const r = await db
        .from("cms_inquiry_comments")
        .insert({
          inquiry_id: input.inquiryId,
          author_id: user.id,
          body: input.body,
        })
        .select()
        .single();
      if (r.error) throw r.error;
      return NextResponse.json(r.data);
    }
    if (action === "album") {
      const input = z
        .object({
          id: uuid.optional(),
          title_bg: z.string().trim().min(1).max(200),
          title_en: z.string().max(200),
          sort_order: z.number().int().min(0),
        })
        .parse(body);
      const r = input.id
        ? await db
            .from("cms_albums")
            .update(input)
            .eq("id", input.id)
            .select()
            .single()
        : await db.from("cms_albums").insert(input).select().single();
      if (r.error) throw r.error;
      return NextResponse.json(r.data);
    }
    if (action === "bulk") {
      const input = z
        .object({
          ids: z.array(uuid).min(1).max(200),
          operation: z.enum(["trash", "restore", "category", "album"]),
          categoryId: uuid.nullable().optional(),
          albumId: uuid.optional(),
        })
        .parse(body);
      if (input.operation === "album") {
        if (!input.albumId) throw new Error("FORBIDDEN");
        const rows = input.ids.map((media_id, sort_order) => ({
          album_id: input.albumId,
          media_id,
          sort_order,
        }));
        const r = await db.from("cms_album_media").upsert(rows);
        if (r.error) throw r.error;
      } else {
        const patch =
          input.operation === "trash"
            ? { deleted_at: new Date().toISOString() }
            : input.operation === "restore"
              ? { deleted_at: null }
              : { category_id: input.categoryId ?? null };
        const r = await db.from("cms_media").update(patch).in("id", input.ids);
        if (r.error) throw r.error;
      }
      return NextResponse.json({ ok: true });
    }
    if (action === "trash") {
      const input = z
        .object({
          table: z.enum(["cms_media", "cms_documents", "cms_albums"]),
          id: uuid,
          restore: z.boolean(),
        })
        .parse(body);
      const r = await db
        .from(input.table)
        .update({ deleted_at: input.restore ? null : new Date().toISOString() })
        .eq("id", input.id);
      if (r.error) throw r.error;
      return NextResponse.json({ ok: true });
    }
    if (action === "version") {
      const input = z.object({ id: uuid }).parse(body);
      const version = await db
        .from("cms_versions")
        .select("*")
        .eq("id", input.id)
        .single();
      if (version.error) throw version.error;
      const table = entity.parse(version.data.entity_table);
      const snapshot = version.data.snapshot;
      let row: Record<string, unknown>;
      if (table === "cms_documents")
        row = {
          ...documentSchema.parse(snapshot),
          deleted_at: snapshot.deleted_at ?? null,
        };
      else if (table === "cms_media")
        row = {
          ...mediaSchema.parse(snapshot),
          deleted_at: snapshot.deleted_at ?? null,
          alt_bg: z
            .string()
            .max(1000)
            .parse(snapshot.alt_bg || ""),
          alt_en: z
            .string()
            .max(1000)
            .parse(snapshot.alt_en || ""),
        };
      else if (table === "cms_albums")
        row = z
          .object({
            title_bg: z.string().min(1).max(200),
            title_en: z.string().max(200),
            sort_order: z.number().int().min(0),
            deleted_at: z.string().nullable(),
          })
          .parse(snapshot);
      else {
        const key = configKey.parse(snapshot.key);
        row = {
          draft: validateConfiguration(key, snapshot.draft),
          updated_by: user.id,
        };
      } // A restored config becomes a draft, never silently publishes.
      delete row.id;
      const r = await db
        .from(table)
        .update(row)
        .eq("id", version.data.entity_id)
        .select()
        .single();
      if (r.error) throw r.error;
      return NextResponse.json({ ok: true });
    }
    throw new Error("FORBIDDEN");
  } catch (e) {
    return error(e);
  }
}
