# Tradisyon Kitchen

Filipino cooking classes in Panglao, Bohol. The Cloudflare Worker serves the site and forwards booking and staff requests to the Supabase request-class Edge Function.

## Build and deploy

Use Node.js 22 or later. Run npm run check and npm run build. The Worker entry point is dist/server/index.js. Run node scripts/deploy.mjs with CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN configured. The existing SUPABASE_URL and SUPABASE_ANON_KEY Worker bindings are retained. Deploy supabase/functions/request-class/index.ts with JWT verification enabled. Its service-role key stays inside Supabase.

For a fresh database apply database/schema.sql followed by database/002_class_calendar.sql. The migration adds calendar tables and preserves earlier requests. Application tables and booking operations are restricted to server access.

## Run the calendar

Open /admin. The project owner can find the generated staff login key in the Supabase Table Editor, in kitchen_admin_access under login_key. Enter it in the staff sign-in form. Staff sessions expire after eight hours. Keep the key private.

Choose a month and date. Set capacity and availability for either 9 AM–1 PM or 2 PM–6 PM, then save the session. Dates start closed. Closing a session preserves existing requests. The calendar shows guest details and requests by time, including older requests without a time slot.

Guests choose a protein or diet and enter dietary restrictions and allergies. Pending and confirmed requests count against capacity. Prices are PHP 1,500 per participant in cash or PHP 1,600 using the supplied PayPal payment link. PayPal payment completion is checked separately in the merchant account.
