import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/supabase";
import { searchPlaces } from "@/lib/places";
import { scoreLead } from "@/lib/score";
import { makeDraft } from "@/lib/draft";
import { CITIES, CATEGORIES, MAX_NEW_PER_RUN, MAX_DRAFTS_PER_RUN } from "@/lib/config";

export const maxDuration = 60;
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret)
    return NextResponse.json({ error: "cron secret is not configured" }, { status: 500 });
  if (req.headers.get("authorization") !== `Bearer ${cronSecret}`)
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  try {
    const supabase = db();
    // Roz alag (shehar, category) jodi: din ke hisaab se rotate
    const day = Math.floor(Date.now() / 86400000);
    const combos = CITIES.flatMap((city) => CATEGORIES.map((category) => ({ city, category })));
    const picks = [0, 1, 2].map((i) => combos[(day * 3 + i) % combos.length]);

    let added = 0;
    let drafted = 0;
    const log: string[] = [];

    for (const { city, category } of picks) {
      if (added >= MAX_NEW_PER_RUN) break;
      try {
      const places = await searchPlaces(`${category} in ${city}`);
      if (places.length === 0) {
        log.push(`${category} / ${city}: no results`);
        continue;
      }
      const ids = places.map((place) => place.place_id);
      const { data: existing, error: existingError } = await supabase
        .from("leads")
        .select("place_id")
        .in("place_id", ids);
      if (existingError) throw existingError;
      const seen = new Set((existing ?? []).map((e) => e.place_id));

      for (const p of places) {
        if (seen.has(p.place_id) || added >= MAX_NEW_PER_RUN) continue;
        const { score, temperature, reasons } = scoreLead(p);
        if (temperature === "cold") continue; // cold lead save nahi karte
        let draft: string | null = null;
        if (temperature === "hot" && drafted < MAX_DRAFTS_PER_RUN) {
          draft = await makeDraft(p, category, reasons);
          drafted++;
        }
        const { error: insertError } = await supabase.from("leads").insert({
          place_id: p.place_id, name: p.name, category, city, address: p.address,
          phone: p.phone ?? null, website: p.website ?? null, maps_url: p.maps_url ?? null,
          rating: p.rating ?? null, reviews: p.reviews ?? null,
          score, temperature, reasons, draft, status: "new",
        });
        if (insertError?.code === "23505") continue;
        if (insertError) throw insertError;
        added++;
      }
      log.push(`${category} / ${city}: ok`);
      } catch (error) {
        const message = error instanceof Error ? error.message : "Unknown error";
        log.push(`${category} / ${city}: ERROR ${message}`);
      }
    }
    return NextResponse.json({ added, drafted, log });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
