import type { Place } from "./places";

const WEAK_SITES = ["facebook.com", "instagram.com", "justdial.com", "indiamart.com", "linktr.ee", "wixsite.com", "business.site", "sites.google.com"];

export function scoreLead(p: Place) {
  let score = 0;
  const reasons: string[] = [];

  if (!p.website) { score += 60; reasons.push("Website nahi hai"); }
  else if (WEAK_SITES.some((d) => p.website!.includes(d))) { score += 45; reasons.push("Sirf social/free page hai, apni website nahi"); }
  else if (!p.website.startsWith("https")) { score += 20; reasons.push("Website HTTPS nahi hai"); }

  if (p.phone) { score += 15; reasons.push("Phone number public hai"); }
  if ((p.reviews ?? 0) >= 20) { score += 15; reasons.push("Chalta hua business (20+ reviews)"); }
  if ((p.rating ?? 0) >= 4) { score += 10; reasons.push("Acchi rating"); }

  const temperature = score >= 70 ? "hot" : score >= 40 ? "warm" : "cold";
  return { score, temperature, reasons };
}
