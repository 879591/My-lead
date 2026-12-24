import type { Place } from "./places";

const WEAK_SITES = ["facebook.com", "instagram.com", "justdial.com", "indiamart.com", "linktr.ee", "wixsite.com", "business.site", "sites.google.com"];

export function scoreLead(p: Place) {
  let score = 0;
  const reasons: string[] = [];
  let url: URL | undefined;
  if (p.website?.trim()) {
    try {
      const candidate = new URL(/^https?:\/\//i.test(p.website) ? p.website : `https://${p.website}`);
      if (candidate.protocol === "http:" || candidate.protocol === "https:") url = candidate;
    } catch { /* Invalid public URLs do not count as a usable website. */ }
  }

  if (!p.website?.trim()) { score += 60; reasons.push("Website nahi hai"); }
  else if (!url) { score += 60; reasons.push("Website link verify nahi ho raha"); }
  else {
    const hostname = url.hostname.toLowerCase().replace(/^www\./, "");
    if (WEAK_SITES.some((domain) => hostname === domain || hostname.endsWith(`.${domain}`))) {
      score += 45;
      reasons.push("Sirf social/free page hai, apni website nahi");
    } else if (url.protocol !== "https:") {
      score += 20;
      reasons.push("Website HTTPS nahi hai");
    }
  }

  if (p.phone) { score += 15; reasons.push("Phone number public hai"); }
  if ((p.reviews ?? 0) >= 20) { score += 15; reasons.push("Chalta hua business (20+ reviews)"); }
  if ((p.rating ?? 0) >= 4) { score += 10; reasons.push("Acchi rating"); }

  const temperature = score >= 70 ? "hot" : score >= 40 ? "warm" : "cold";
  return { score, temperature, reasons };
}
