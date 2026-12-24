import { NextRequest, NextResponse } from "next/server";
import { authorizeDashboard } from "@/lib/auth";
import { readJson } from "@/lib/http";
import { parseLeadInput } from "@/lib/lead-input";
import { makeDraft } from "@/lib/draft";
import { scoreLead } from "@/lib/score";
import { db } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const denied = authorizeDashboard(request);
  if (denied) return denied;

  try {
    const { data, error } = await db()
      .from("leads")
      .select("*")
      .order("score", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(1000);
    if (error) throw error;
    return NextResponse.json({ leads: data ?? [] }, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const denied = authorizeDashboard(request);
  if (denied) return denied;

  const parsedBody = await readJson(request);
  if ("error" in parsedBody) return NextResponse.json({ error: parsedBody.error }, { status: 400 });
  const parsed = parseLeadInput(parsedBody.value, false);
  if ("error" in parsed) return NextResponse.json({ error: parsed.error }, { status: 400 });

  try {
    const input = parsed.value;
    const { score, temperature, reasons } = scoreLead({
      place_id: "manual",
      name: input.name,
      website: input.website ?? undefined,
      phone: input.phone ?? undefined,
      rating: input.rating ?? undefined,
      reviews: input.reviews ?? undefined,
    });
    const draft = input.draft ?? makeDraft({ place_id: "manual", name: input.name }, input.category, reasons);
    const { data, error } = await db()
      .from("leads")
      .insert({
        place_id: `manual:${crypto.randomUUID()}`,
        name: input.name,
        category: input.category,
        city: input.city,
        address: input.address,
        phone: input.phone,
        website: input.website,
        rating: input.rating,
        reviews: input.reviews,
        score,
        temperature,
        reasons,
        draft,
        status: input.status,
        source: "manual",
      })
      .select("*")
      .single();
    if (error) throw error;
    return NextResponse.json({ lead: data }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
