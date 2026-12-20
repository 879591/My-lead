export type Place = {
  place_id: string; name: string; address?: string; phone?: string;
  website?: string; maps_url?: string; rating?: number; reviews?: number;
};

// Google Places API (New) - Text Search. Sirf public business data aata hai.
export async function searchPlaces(query: string): Promise<Place[]> {
  const res = await fetch("https://places.googleapis.com/v1/places:searchText", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": process.env.GOOGLE_PLACES_API_KEY!,
      "X-Goog-FieldMask":
        "places.id,places.displayName,places.formattedAddress,places.nationalPhoneNumber,places.websiteUri,places.googleMapsUri,places.rating,places.userRatingCount",
    },
    body: JSON.stringify({ textQuery: query, pageSize: 20 }),
  });
  if (!res.ok) throw new Error(`Places API ${res.status}: ${await res.text()}`);
  const data = await res.json();
  return (data.places ?? []).map((p: any) => ({
    place_id: p.id,
    name: p.displayName?.text ?? "",
    address: p.formattedAddress,
    phone: p.nationalPhoneNumber,
    website: p.websiteUri,
    maps_url: p.googleMapsUri,
    rating: p.rating,
    reviews: p.userRatingCount,
  }));
}
