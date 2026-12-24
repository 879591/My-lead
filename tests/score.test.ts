import assert from "node:assert/strict";
import test from "node:test";
import { scoreLead } from "../lib/score";
import { searchPlaces } from "../lib/places";

test("scores a business with no website and strong contact/reputation signals as hot", () => {
  const result = scoreLead({
    place_id: "test-place",
    name: "Test business",
    phone: "+91 98765 43210",
    reviews: 20,
    rating: 4,
  });

  assert.equal(result.score, 100);
  assert.equal(result.temperature, "hot");
});

test("scores a business with no website but no other signals as warm", () => {
  const result = scoreLead({ place_id: "test-place", name: "Test business" });

  assert.equal(result.score, 60);
  assert.equal(result.temperature, "warm");
});

test("scores a valid secure website without other signals as cold", () => {
  const result = scoreLead({
    place_id: "test-place",
    name: "Test business",
    website: "https://example.org",
  });

  assert.equal(result.score, 0);
  assert.equal(result.temperature, "cold");
});

test("recognizes hosted listing pages by domain boundary", () => {
  const result = scoreLead({
    place_id: "test-place",
    name: "Test business",
    website: "https://my-page.business.site",
  });

  assert.equal(result.score, 45);
  assert.equal(result.temperature, "warm");
  assert.match(result.reasons[0], /social\/free page/);
});

test("does not call Google Places while the paid provider is disabled", async () => {
  const previous = process.env.GOOGLE_PLACES_ENABLED;
  process.env.GOOGLE_PLACES_ENABLED = "false";
  try {
    await assert.rejects(
      searchPlaces("clinic in Basti"),
      /Google Places search disabled/,
    );
  } finally {
    if (previous === undefined) delete process.env.GOOGLE_PLACES_ENABLED;
    else process.env.GOOGLE_PLACES_ENABLED = previous;
  }
});
