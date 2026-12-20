# SDR Lead Agent (website leads, roz automatic)

## Setup (ek baar)
1. Supabase me `supabase.sql` chalao (SQL Editor).
2. Google Cloud me "Places API (New)" enable karke API key banao.
3. `.env.example` ko Vercel > Project > Settings > Environment Variables me daalo.
   `CRON_SECRET` aur `DASHBOARD_KEY` khud ka lamba password rakho.
4. GitHub par push karo, Vercel par deploy karo. `vercel.json` ka cron roz 02:00 UTC (7:30 IST) par `/api/hunt` chalayega.
5. Dashboard: `https://TUMHARA-APP.vercel.app/?key=DASHBOARD_KEY`

## Test turant
curl -H "Authorization: Bearer CRON_SECRET" https://TUMHARA-APP.vercel.app/api/hunt

## Badalna
`lib/config.ts` me shehar aur business category badlo.
Message bhejna aapke haath me hai: dashboard par "WhatsApp kholo" dabao, draft dekho, phir bhejo.
