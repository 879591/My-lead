import { NextRequest, NextResponse } from "next/server";
import { authorizeDashboard } from "@/lib/auth";
import { readJson } from "@/lib/http";
import { parseLeadInput } from "@/lib/lead-input";
import { scoreLead } from "@/lib/score";
import { db } from "@/lib/supabase";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const denied = authorizeDashboard(request);
  if (denied) return denied;

  const { id } = await context.params;
  if (!UUID_PATTERN.test(id)) return NextResponse.json({ error: "invalid lead id" }, { status: 400 });
  const parsedBody = await readJson(request);
  if ("error" in parsedBody) return NextResponse.json({ error: parsedBody.error }, { status: 400 });
  const parsed = parseLeadInput(parsedBody.value, true);
  if ("error" in parsed) return NextResponse.json({ error: parsed.error }, { status: 400 });

  try {
    const supabase = db();
    const { data: current, error: readError } = await supabase
      .from("leads")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    if (readError) throw readError;
    if (!current) return NextResponse.json({ error: "lead not found" }, { status: 404 });

    const changes = parsed.value;
    const update: Record<string, unknown> = {
      ...changes,
      updated_at: new Date().toISOString(),
    };
    if (["website", "phone", "rating", "reviews"].some((key) => key in changes)) {
      const { score, temperature, reasons } = scoreLead({
        place_id: current.place_id,
        name: changes.name ?? current.name,
        website: changes.website === undefined ? current.website ?? undefined : changes.website ?? undefined,
        phone: changes.phone === undefined ? current.phone ?? undefined : changes.phone ?? undefined,
        rating: changes.rating === undefined ? current.rating ?? undefined : changes.rating ?? undefined,
        reviews: changes.reviews === undefined ? current.reviews ?? undefined : changes.reviews ?? undefined,
      });
      update.score = score;
      update.temperature = temperature;
      update.reasons = reasons;
    }

    const { data, error } = await supabase
      .from("leads")
      .update(update)
      .eq("id", id)
      .select("*")
      .single();
    if (error) throw error;
    return NextResponse.json({ lead: data });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const denied = authorizeDashboard(request);
  if (denied) return denied;
  const { id } = await context.params;
  if (!UUID_PATTERN.test(id)) return NextResponse.json({ error: "invalid lead id" }, { status: 400 });

  try {
    const { data, error } = await db()
      .from("leads")
      .delete()
      .eq("id", id)
      .select("id")
      .maybeSingle();
    if (error) throw error;
    if (!data) return NextResponse.json({ error: "lead not found" }, { status: 404 });
    return NextResponse.json({ deleted: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
