import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/supabase";
import { searchPlaces } from "@/lib/places";
import { scoreLead } from "@/lib/score";
import { makeDraft } from "@/lib/draft";
import { CITIES, CATEGORIES, MAX_NEW_PER_RUN, MAX_DRAFTS_PER_RUN } from "@/lib/config";

export const maxDuration = 60;
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  // Vercel Cron khud ye header bhejta hai
  if (req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`)
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const supabase = db();
  // Roz alag (shehar, category) jodi: din ke hisaab se rotate
  const day = Math.floor(Date.now() / 86400000);
  const combos = CITIES.flatMap((c) => CATEGORIES.map((k) => ({ city: c, category: k })));
  const picks = [0, 1, 2].map((i) => combos[(day * 3 + i) % combos.length]);

  let added = 0, drafted = 0;
  const log: string[] = [];

  for (const { city, category } of picks) {
    if (added >= MAX_NEW_PER_RUN) break;
    try {
      const places = await searchPlaces(`${category} in ${city}`);
      const ids = places.map((p) => p.place_id);
      const { data: existing } = await supabase.from("leads").select("place_id").in("place_id", ids);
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
        await supabase.from("leads").insert({
          place_id: p.place_id, name: p.name, category, city, address: p.address,
          phone: p.phone ?? null, website: p.website ?? null, maps_url: p.maps_url ?? null,
          rating: p.rating ?? null, reviews: p.reviews ?? null,
          score, temperature, reasons, draft,
        });
        added++;
      }
      log.push(`${category} / ${city}: ok`);
    } catch (e: any) {
      log.push(`${category} / ${city}: ERROR ${e.message}`);
    }
  }
  return NextResponse.json({ added, drafted, log });
}
