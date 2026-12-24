import { CATEGORIES, CITIES, MAX_NEW_PER_RUN, PLACES_SEARCHES_PER_RUN } from "@/lib/config";
import { makeDraft } from "@/lib/draft";
import { searchPlaces } from "@/lib/places";
import { scoreLead } from "@/lib/score";
import { db } from "@/lib/supabase";

export async function collectLeads() {
  if (process.env.GOOGLE_PLACES_ENABLED !== "true" || !process.env.GOOGLE_PLACES_API_KEY) {
    return Response.json(
      { error: "Lead discovery is disabled. Configure Places API and explicitly set GOOGLE_PLACES_ENABLED=true." },
      { status: 503 },
    );
  }

  try {
    const supabase = db();
    const combinations = CITIES.flatMap((city) => CATEGORIES.map((category) => ({ city, category })));
    if (combinations.length === 0) {
      return Response.json({ error: "No search cities or categories configured" }, { status: 500 });
    }

    const day = Math.floor(Date.now() / 86_400_000);
    const picks = Array.from({ length: Math.min(PLACES_SEARCHES_PER_RUN, combinations.length) }, (_, index) =>
      combinations[(day * PLACES_SEARCHES_PER_RUN + index) % combinations.length],
    );
    let added = 0;
    let drafted = 0;
    let successfulSearches = 0;
    const log: string[] = [];

    for (const { city, category } of picks) {
      if (added >= MAX_NEW_PER_RUN) break;
      try {
        const places = await searchPlaces(`${category} in ${city}`);
        successfulSearches++;
        if (places.length === 0) {
          log.push(`${category} / ${city}: no results`);
          continue;
        }

        const { data: existing, error: existingError } = await supabase
          .from("leads")
          .select("place_id")
          .in("place_id", places.map((place) => place.place_id));
        if (existingError) throw existingError;
        const seen = new Set((existing ?? []).map((entry) => entry.place_id));

        for (const place of places) {
          if (seen.has(place.place_id) || added >= MAX_NEW_PER_RUN) continue;
          const { score, temperature, reasons } = scoreLead(place);
          const draft = makeDraft(place, category, reasons);
          const { error: insertError } = await supabase.from("leads").insert({
            place_id: place.place_id,
            name: place.name,
            category,
            city,
            address: place.address ?? null,
            phone: place.phone ?? null,
            website: place.website ?? null,
            maps_url: place.maps_url ?? null,
            rating: place.rating ?? null,
            reviews: place.reviews ?? null,
            score,
            temperature,
            reasons,
            draft,
            source: "places",
            status: "new",
          });
          if (insertError?.code === "23505") continue;
          if (insertError) throw insertError;
          seen.add(place.place_id);
          added++;
          drafted++;
        }
        log.push(`${category} / ${city}: ok`);
      } catch (error) {
        const message = error instanceof Error ? error.message : "Unknown error";
        log.push(`${category} / ${city}: ERROR ${message}`);
      }
    }

    if (successfulSearches === 0) {
      return Response.json({ error: "All business searches failed", log }, { status: 502 });
    }
    return Response.json({ added, drafted, log });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return Response.json({ error: message }, { status: 500 });
  }
}
