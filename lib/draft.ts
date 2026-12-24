import type { Place } from "./places";

// Local-only draft; WhatsApp par bhejne ka faisla user karta hai.
export function makeDraft(p: Place, category: string, reasons: string[]): string {
  const owner = process.env.OWNER_NAME ?? "Suraj";
  const businessName = process.env.BUSINESS_NAME ?? "website design service";
  const signal = reasons[0] ?? "aapke online presence";
  return `Namaste! Main ${owner} hoon, ${businessName} se. Maine ${category} "${p.name}" ke baare me dekha. ${signal} ke liye ek professional website aapke business ko online dikhane me madad kar sakti hai. Agar aap interested hon to kya hum is baare me 2 minute baat kar sakte hain?`;
}
