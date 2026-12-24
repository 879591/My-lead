import assert from "node:assert/strict";
import test from "node:test";
import { parseLeadInput } from "../lib/lead-input";

test("validates and normalizes manual lead details", () => {
  const parsed = parseLeadInput({
    name: "  Sample listing  ",
    category: "clinic",
    city: "Basti",
    phone: "9876543210",
    website: "sample.example",
    address: "",
    rating: "4.5",
    reviews: "20",
    draft: "",
  }, false);

  assert.ok("value" in parsed);
  if (!parsed.value) throw new Error("expected valid parsed lead");
  assert.equal(parsed.value.name, "Sample listing");
  assert.equal(parsed.value.website, "https://sample.example/");
  assert.equal(parsed.value.rating, 4.5);
  assert.equal(parsed.value.reviews, 20);
  assert.equal(parsed.value.address, null);
});

test("rejects malformed business URLs, out-of-range ratings, and unknown fields", () => {
  assert.ok("error" in parseLeadInput({
    name: "Sample listing",
    category: "clinic",
    city: "Basti",
    website: "javascript:alert(1)",
  }, false));
  assert.ok("error" in parseLeadInput({
    name: "Sample listing",
    category: "clinic",
    city: "Basti",
    rating: 6,
  }, false));
  assert.ok("error" in parseLeadInput({ name: "Sample listing", internal: true }, true));
});

test("allows a status-only partial update", () => {
  const parsed = parseLeadInput({ status: "replied" }, true);

  assert.ok("value" in parsed);
  assert.deepEqual(parsed.value, { status: "replied" });
});
