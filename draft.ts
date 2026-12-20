import type { Place } from "./places";

// Hinglish WhatsApp draft. Ye sirf DRAFT hai - kuch bhi apne aap nahi bheja jaata.
export async function makeDraft(p: Place, category: string, reasons: string[]): Promise<string> {
  const owner = process.env.OWNER_NAME ?? "Suraj";
  const fallback =
    `Namaste! Main ${owner} hoon, Supriya Digital Research se. Maine aapke ${category} "${p.name}" ko Google par dekha. ` +
    `${reasons[0] ?? "Aapke business ke liye website"} - hum kam kharch me professional website bana dete hain jisse aapko aur customers mil sakte hain. ` +
    `Kya main 2 minute me bata sakta hoon?`;

  if (!process.env.ANTHROPIC_API_KEY) return fallback;
  try {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": process.env.ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: process.env.ANTHROPIC_MODEL ?? "claude-sonnet-5-5",
        max_tokens: 300,
        messages: [{
          role: "user",
          content:
            `Ek chhota, vinamra WhatsApp message Hinglish me likho (max 70 shabd). Bhejne wala: ${owner}, website designer (Supriya Digital Research, Basti UP). ` +
            `Business: ${p.name}, type: ${category}, shehar: ${p.address}. Website ki halat: ${reasons.join(", ")}. ` +
            `Koi jhooth ya guarantee nahi, koi daam nahi. End me poochho ki kya baat kar sakte hain. Sirf message likho.`,
        }],
      }),
    });
    const data = await res.json();
    return data.content?.[0]?.text?.trim() || fallback;
  } catch {
    return fallback;
  }
}
