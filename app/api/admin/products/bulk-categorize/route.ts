import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "../../../../../lib/supabaseAdmin";

interface BulkUpdate {
  id: string;
  storeIds: string[];
  categoryIds: string[];
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const updates: BulkUpdate[] = body.updates;
    if (!Array.isArray(updates) || updates.length === 0) {
      return NextResponse.json({ success: false, error: "No updates provided." }, { status: 400 });
    }

    for (const u of updates) {
      if (!Array.isArray(u.storeIds) || u.storeIds.length === 0) {
        return NextResponse.json({ success: false, error: `Product ${u.id}: select at least one store.` }, { status: 400 });
      }
      if (!Array.isArray(u.categoryIds) || u.categoryIds.length === 0) {
        return NextResponse.json({ success: false, error: `Product ${u.id}: select at least one category.` }, { status: 400 });
      }
    }

    const supabase = getSupabaseAdmin();
    const productIds = updates.map((u) => u.id);

    const { error: deleteCategoriesError } = await supabase.from("product_categories").delete().in("product_id", productIds);
    if (deleteCategoriesError) return NextResponse.json({ success: false, error: deleteCategoriesError.message }, { status: 400 });

    const categoryRows = updates.flatMap((u) => u.categoryIds.map((categoryId) => ({ product_id: u.id, category_id: categoryId })));
    const { error: insertCategoriesError } = await supabase.from("product_categories").insert(categoryRows);
    if (insertCategoriesError) return NextResponse.json({ success: false, error: insertCategoriesError.message }, { status: 400 });

    const { error: deleteStoresError } = await supabase.from("product_stores").delete().in("product_id", productIds);
    if (deleteStoresError) return NextResponse.json({ success: false, error: deleteStoresError.message }, { status: 400 });

    const storeRows = updates.flatMap((u) => u.storeIds.map((storeId) => ({ product_id: u.id, store_id: storeId })));
    const { error: insertStoresError } = await supabase.from("product_stores").insert(storeRows);
    if (insertStoresError) return NextResponse.json({ success: false, error: insertStoresError.message }, { status: 400 });

    return NextResponse.json({ success: true, count: updates.length });
  } catch (err) {
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : "Unknown error" },
      { status: 500 }
    );
  }
}
