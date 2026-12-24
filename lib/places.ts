export type Place = {
  place_id: string; name: string; address?: string; phone?: string;
  website?: string; maps_url?: string; rating?: number; reviews?: number;
};

// Google Places API billing ho sakti hai; explicit enable flag ke bina call nahi hota.
export async function searchPlaces(query: string): Promise<Place[]> {
  if (process.env.GOOGLE_PLACES_ENABLED !== "true") {
    throw new Error("Google Places search disabled; set GOOGLE_PLACES_ENABLED=true after enabling billing");
  }
  const apiKey = process.env.GOOGLE_PLACES_API_KEY;
  if (!apiKey) throw new Error("GOOGLE_PLACES_API_KEY is not configured");
  const res = await fetch("https://places.googleapis.com/v1/places:searchText", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": apiKey,
      "X-Goog-FieldMask":
        "places.id,places.displayName,places.formattedAddress,places.nationalPhoneNumber,places.websiteUri,places.googleMapsUri,places.rating,places.userRatingCount",
    },
    body: JSON.stringify({ textQuery: query, pageSize: 20 }),
  });
  if (!res.ok) throw new Error(`Places API returned HTTP ${res.status}`);
  const data: { places?: Array<{
    id: string;
    displayName?: { text?: string };
    formattedAddress?: string;
    nationalPhoneNumber?: string;
    websiteUri?: string;
    googleMapsUri?: string;
    rating?: number;
    userRatingCount?: number;
  }> } = await res.json();
  return (data.places ?? []).filter((place) => place.id && place.displayName?.text).map((p) => ({
    place_id: p.id,
    name: p.displayName!.text!,
    address: p.formattedAddress,
    phone: p.nationalPhoneNumber,
    website: p.websiteUri,
    maps_url: p.googleMapsUri,
    rating: p.rating,
    reviews: p.userRatingCount,
  }));
}
