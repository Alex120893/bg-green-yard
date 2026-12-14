import { NextResponse } from "next/server";
import { systemClient, requireAdmin } from "@/lib/cms/server";
import { uuid } from "@/lib/cms/model";
export const dynamic = "force-dynamic";
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const id = (await params).id;
  if (!uuid.safeParse(id).success)
    return new NextResponse(null, { status: 404 });
  try {
    const db = systemClient();
    const r = await db
      .from("cms_media")
      .select("published,storage_path,kind,deleted_at")
      .eq("id", id)
      .single();
    if (
      r.error ||
      (!r.data.storage_path &&
        !new URL(_request.url).searchParams.has("poster"))
    )
      return new NextResponse(null, { status: 404 });
    if (!r.data.published || r.data.deleted_at) {
      try {
        await requireAdmin();
      } catch {
        return new NextResponse(null, { status: 404 });
      }
    }
    const poster = new URL(_request.url).searchParams.get("poster");
    let path = r.data.storage_path || "";
    if (poster !== null) {
      if (r.data.kind !== "video" || !uuid.safeParse(poster).success)
        return new NextResponse(null, { status: 404 });
      path = `${id}.${poster}.poster.webp`;
      const exists = await db.storage.from("cms-originals").info(path);
      if (exists.error) return new NextResponse(null, { status: 404 });
    }
    if (
      new URL(_request.url).searchParams.get("thumbnail") === "1" &&
      r.data.kind === "image"
    ) {
      const thumb = `${id}.thumb.webp`;
      const exists = await db.storage.from("cms-originals").info(thumb);
      if (!exists.error) path = thumb;
    }
    const signed = await db.storage
      .from("cms-originals")
      .createSignedUrl(path, 60);
    if (signed.error) throw signed.error;
    return NextResponse.redirect(signed.data.signedUrl, {
      status: 307,
      headers: {
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
        "Referrer-Policy": "no-referrer",
      },
    });
  } catch {
    return new NextResponse(null, {
      status: 503,
      headers: { "Cache-Control": "no-store" },
    });
  }
}
