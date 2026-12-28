import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "../../../lib/supabaseAdmin";

// Public (unauthenticated) endpoint — a shopper uploads their own photo for
// a "photo" personalization field (e.g. a custom frame/mug) before it's
// ever added to the cart. Kept outside /api/admin so proxy.ts's admin-only
// gate doesn't block it. Size/type limits below exist because this is the
// one upload path on the site anyone can hit without logging in.
const MAX_BYTES = 8 * 1024 * 1024;

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    if (!file) {
      return NextResponse.json({ success: false, error: "No file uploaded" }, { status: 400 });
    }
    if (!file.type.startsWith("image/")) {
      return NextResponse.json({ success: false, error: "Only image files are allowed." }, { status: 400 });
    }
    if (file.size > MAX_BYTES) {
      return NextResponse.json({ success: false, error: "Photo is too large (max 8MB)." }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const cleanName = (file.name || "photo.jpg").replace(/[^a-zA-Z0-9.]/g, "_");
    const objectPath = `customer-uploads/${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${cleanName}`;

    const supabase = getSupabaseAdmin();
    const { error: uploadError } = await supabase.storage
      .from("site-assets")
      .upload(objectPath, buffer, { contentType: file.type });
    if (uploadError) return NextResponse.json({ success: false, error: uploadError.message }, { status: 400 });

    const { data } = supabase.storage.from("site-assets").getPublicUrl(objectPath);
    return NextResponse.json({ success: true, url: data.publicUrl });
  } catch (err) {
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : "Unknown error" },
      { status: 500 }
    );
  }
}
