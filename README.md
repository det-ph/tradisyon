# Tradisyon Kitchen

Filipino cooking classes in a brown and cream design. Includes home, classes and a booking request flow.

## Run checks and build

Requires Node.js 22 or later. There are no package dependencies.

npm run check
npm run build

## Supabase

Apply database/schema.sql to the selected Supabase project after reviewing existing tables.
The table uses RLS. Only the server-side service role can read or write requests.
The request function makes retries idempotent.

Configure SUPABASE_URL and SUPABASE_ANON_KEY as Cloudflare Worker bindings.
The Worker calls the Supabase Edge Function, which validates requests and writes through its server-side service role.

## Cloudflare

The build emits dist/server/index.js, a complete Worker ES module including assets.
Set CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN, then run node scripts/deploy.mjs.
Enable the Worker's workers.dev address or attach a domain in Cloudflare.

## Content

Class menus are proposals. Dates, times, prices, venue and confirmation procedures need business details.
Bookings are requests awaiting confirmation. No payment is collected.
