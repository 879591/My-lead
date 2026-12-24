# Lead Saathi

Lead Saathi public business listings se local website prospects dhoondhta hai aur unhe manage karne ka dashboard deta hai. Har lead ka score/Hot-Warm-Cold level, editable WhatsApp draft, status, search aur filters available hain. WhatsApp sirf prefilled draft kholta hai—message ya call kabhi automatically send nahi hoti.

## Setup

1. Supabase project banakar SQL Editor me `supabase.sql` chalao. Script table aur indexes banata hai, Row Level Security enable karta hai, aur purane table par status/temperature/source migrations bhi lagata hai.
2. Repo Vercel par import karo. Vercel Project Settings > Environment Variables me `.env.example` ke values set karo; secrets ko kabhi `NEXT_PUBLIC_` naam mat do.
3. Vercel par deploy karo. Dashboard URL kholo, `DASHBOARD_KEY` se sign in karo. Manual entry, search/filter, edit/delete aur WhatsApp draft wahin use kar sakte ho.
4. Daily discovery `/api/hunt/cron` par roz 02:00 UTC (India me 07:30) chalegi. Vercel Cron request ko `CRON_SECRET` Bearer header se authorize karta hai. `vercel.json` schedule enable karne ke liye Vercel deployment plan me Cron support zaroori hai.
5. **Paid Places search default se band hai.** Google Places API use karne se pehle uski billing/pricing ko khud review/approve karo; phir hi `GOOGLE_PLACES_API_KEY` set karke `GOOGLE_PLACES_ENABLED=true` karo. Isse pehle scheduled job koi Places request nahi bhejega. Koi AI draft API integration ya automatic outreach nahi hai.

## Local development

```sh
npm install
cp .env.example .env.local
npm run dev
```

Node.js 20.9+ use karein. `.env.local` me Supabase project URL, service-role key aur dashboard key bharne ke baad `http://localhost:3000` kholo. Supabase service-role key sirf server environment me rahe; anon/public key ke roop me publish mat karo.

## Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Supabase project URL; app ise server-side use karta hai |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes | Server-only database access; kabhi browser/client me expose na karein |
| `DASHBOARD_KEY` | Yes | Dashboard login aur manual hunt/lead APIs |
| `CRON_SECRET` | Yes for schedule | Vercel Cron authorization |
| `GOOGLE_PLACES_ENABLED` | No; defaults off | Paid Places search ko explicitly enable karta hai (`true` only after billing approval) |
| `GOOGLE_PLACES_API_KEY` | Only when Places enabled | Google Places API key |
| `OWNER_NAME` | No | WhatsApp draft me aapka naam |
| `BUSINESS_NAME` | No | WhatsApp draft me aapki service/business ka naam |

## Endpoints and checks

- `GET /api/leads` — dashboard key ke saath lead list.
- `POST /api/leads` — dashboard key ke saath manual lead add.
- `PATCH /api/leads/:id` — dashboard key ke saath lead/status/draft update; scoring fields badalne par score dobara calculate hota hai.
- `DELETE /api/leads/:id` — dashboard key ke saath lead delete.
- `POST /api/hunt/manual` — dashboard key ke saath manually business search.
- `GET /api/hunt/cron` — `Authorization: Bearer CRON_SECRET` se daily discovery.

Target shehar/categories `lib/config.ts` me badlo. API usage/billing aur local marketing/consent requirements ka dhyan rakho; har business detail ko contact se pehle verify karo.

```sh
npm test
npm run lint
npm run typecheck
npm run build
```
