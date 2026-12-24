export const LEAD_STATUSES = ["new", "contacted", "replied", "not_interested", "converted"] as const;
export type LeadStatus = (typeof LEAD_STATUSES)[number];

export type LeadInput = {
  name: string;
  category: string;
  city: string;
  address: string | null;
  phone: string | null;
  website: string | null;
  rating: number | null;
  reviews: number | null;
  status: LeadStatus;
  draft: string | null;
};

type Validation<T> = { value: T; error?: never } | { error: string; value?: never };
type PartialLeadInput = Partial<LeadInput>;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readText(value: unknown, label: string, maxLength: number, nullable: boolean) {
  if (value === null && nullable) return { value: null as string | null };
  if (typeof value !== "string") return { error: `${label} must be text` };
  const text = value.trim();
  if (!text && nullable) return { value: null as string | null };
  if (!text) return { error: `${label} is required` };
  if (text.length > maxLength) return { error: `${label} is too long` };
  return { value: text as string | null };
}

function readNumber(value: unknown, label: string, max: number, integer = false) {
  if (value === null || value === "") return { value: null as number | null };
  const number = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(number) || number < 0 || number > max || (integer && !Number.isInteger(number))) {
    return { error: `${label} is invalid` };
  }
  return { value: number as number | null };
}

function readWebsite(value: unknown) {
  const parsed = readText(value, "website", 500, true);
  if (parsed.error || !parsed.value) return parsed;
  if (/^[a-z][a-z0-9+.-]*:/i.test(parsed.value) && !/^https?:\/\//i.test(parsed.value)) {
    return { error: "website must use HTTP or HTTPS" };
  }
  try {
    const url = new URL(/^https?:\/\//i.test(parsed.value) ? parsed.value : `https://${parsed.value}`);
    if (url.protocol !== "https:" && url.protocol !== "http:") return { error: "website must use HTTP or HTTPS" };
    return { value: url.toString() as string | null };
  } catch {
    return { error: "website must be a valid URL" };
  }
}

const FIELD_NAMES = new Set([
  "name", "category", "city", "address", "phone", "website",
  "rating", "reviews", "status", "draft",
]);

export function parseLeadInput(input: unknown, partial: false): Validation<LeadInput>;
export function parseLeadInput(input: unknown, partial: true): Validation<PartialLeadInput>;
export function parseLeadInput(input: unknown, partial: boolean): Validation<LeadInput | PartialLeadInput> {
  if (!isRecord(input)) return { error: "request body must be an object" };
  const unknownFields = Object.keys(input).filter((key) => !FIELD_NAMES.has(key));
  if (unknownFields.length) return { error: `unknown field: ${unknownFields[0]}` };
  if (partial && Object.keys(input).length === 0) return { error: "at least one field is required" };

  const output: PartialLeadInput = {};
  const setText = (key: "name" | "category" | "city" | "address" | "phone" | "draft", max: number, nullable: boolean) => {
    if (!(key in input) && partial) return undefined;
    const result = readText(input[key] ?? (nullable ? null : undefined), key, max, nullable);
    if (result.error) return result.error;
    switch (key) {
      case "name":
        if (typeof result.value !== "string") return "name is required";
        output.name = result.value;
        break;
      case "category":
        if (typeof result.value !== "string") return "category is required";
        output.category = result.value;
        break;
      case "city":
        if (typeof result.value !== "string") return "city is required";
        output.city = result.value;
        break;
      case "address":
        output.address = result.value;
        break;
      case "phone":
        output.phone = result.value;
        break;
      case "draft":
        output.draft = result.value;
        break;
    }
    return undefined;
  };
  for (const [field, length] of [["name", 180], ["category", 80], ["city", 120]] as const) {
    const error = setText(field, length, false);
    if (error) return { error };
  }
  for (const [field, length] of [["address", 300], ["phone", 50], ["draft", 3000]] as const) {
    const error = setText(field, length, true);
    if (error) return { error };
  }

  if ("website" in input || !partial) {
    const website = readWebsite(input.website ?? null);
    if (website.error) return { error: website.error };
    output.website = website.value;
  }
  if ("rating" in input || !partial) {
    const rating = readNumber(input.rating ?? null, "rating", 5);
    if (rating.error) return { error: rating.error };
    output.rating = rating.value;
  }
  if ("reviews" in input || !partial) {
    const reviews = readNumber(input.reviews ?? null, "reviews", 2_147_483_647, true);
    if (reviews.error) return { error: reviews.error };
    output.reviews = reviews.value;
  }
  if ("status" in input || !partial) {
    const status = input.status ?? "new";
    if (typeof status !== "string" || !LEAD_STATUSES.includes(status as LeadStatus)) {
      return { error: "status is invalid" };
    }
    output.status = status as LeadStatus;
  }

  if (!partial) {
    if (!output.name || !output.category || !output.city) {
      return { error: "name, category, and city are required" };
    }
    return {
      value: {
        name: output.name,
        category: output.category,
        city: output.city,
        address: output.address ?? null,
        phone: output.phone ?? null,
        website: output.website ?? null,
        rating: output.rating ?? null,
        reviews: output.reviews ?? null,
        status: output.status ?? "new",
        draft: output.draft ?? null,
      },
    };
  }
  return { value: output };
}
