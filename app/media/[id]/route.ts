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
      .select("published,storage_path,kind")
      .eq("id", id)
      .single();
    if (r.error || !r.data.storage_path)
      return new NextResponse(null, { status: 404 });
    if (!r.data.published) {
      try {
        await requireAdmin();
      } catch {
        return new NextResponse(null, { status: 404 });
      }
    }
    let path = r.data.storage_path;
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
