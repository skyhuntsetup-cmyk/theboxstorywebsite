import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "../../../../../lib/supabaseAdmin";

interface BulkDetailUpdate {
  id: string;
  name: string;
  price: number;
  stock_quantity: number | null;
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const updates: BulkDetailUpdate[] = body.updates;
    if (!Array.isArray(updates) || updates.length === 0) {
      return NextResponse.json({ success: false, error: "No updates provided." }, { status: 400 });
    }

    for (const u of updates) {
      if (!u.id || !u.name || typeof u.price !== "number" || Number.isNaN(u.price)) {
        return NextResponse.json({ success: false, error: `Invalid price/name for product ${u.id}.` }, { status: 400 });
      }
    }

    const supabase = getSupabaseAdmin();
    // A single upsert call updates every row at once. Postgres validates the
    // candidate INSERT row's NOT NULL constraints before resolving ON
    // CONFLICT, so `name` (NOT NULL, no default) must ride along even though
    // only price/stock_quantity actually change — image/description/etc.
    // are untouched since ON CONFLICT DO UPDATE only sets listed columns.
    const rows = updates.map((u) => ({
      id: u.id,
      name: u.name,
      price: u.price,
      stock_quantity: u.stock_quantity === null || u.stock_quantity === undefined ? null : Number(u.stock_quantity),
    }));
    const { error } = await supabase.from("products").upsert(rows, { onConflict: "id" });
    if (error) return NextResponse.json({ success: false, error: error.message }, { status: 400 });

    return NextResponse.json({ success: true, count: updates.length });
  } catch (err) {
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : "Unknown error" },
      { status: 500 }
    );
  }
}
