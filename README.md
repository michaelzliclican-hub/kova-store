# KOVA Studio — Angular + Supabase E-Commerce MVP

A modern single-brand e-commerce web application built with:
- **Angular (Standalone Components + Signals + New Control Flow, SPA)**
- **Tailwind CSS v4 + Angular CDK** (accessible slide-over cart drawer & editorial UI)
- **Supabase** (PostgreSQL + Row-Level Security + Auth + Storage + Edge Functions)
- **Stripe Checkout** (server-validated checkout session & webhook inventory decrement)

## Quick Start (Zero-Config Demo Mode)

The app automatically runs in **Demo Mode** when `supabaseUrl` and `supabaseAnonKey` are blank in `src/environments/environment.development.ts`:

```bash
npm install
npm start
```

In Demo Mode you get:
- 8 seeded physical products with size/color variants and per-variant stock
- Persistent cart drawer (`localStorage`) with free-shipping progress bar
- 1-click **Demo Customer** and **Demo Admin** sign-in at `/login`
- Simulated Stripe Checkout that creates orders and decrements variant inventory
- Full `/admin` dashboard (KPIs, low-stock alerts, product + variant CRUD, order status management)

## Connecting Live Supabase & Stripe

1. Create a Supabase project and run `supabase/migrations/001_initial_schema.sql` in the SQL Editor.
2. Optionally run `supabase/seed.sql` to populate initial categories and products.
3. Promote your account to admin:
   ```sql
   update public.profiles set role = 'admin' where email = 'you@example.com';
   ```
4. Deploy the Stripe Edge Functions and set secrets:
   ```bash
   supabase secrets set STRIPE_SECRET_KEY=sk_test_... STRIPE_WEBHOOK_SECRET=whsec_...
   supabase functions deploy create-checkout-session
   supabase functions deploy stripe-webhook --no-verify-jwt
   ```
5. Paste your `supabaseUrl`, `supabaseAnonKey`, and `stripePublishableKey` into `src/environments/environment.development.ts` and `src/environments/environment.ts`.

## Customizing Your Brand

Edit `src/app/core/config/store.config.ts` to change the brand name, currency symbol/code, flat shipping rate, and free-shipping threshold.

## Deployment

This app builds a static Angular SPA to `dist/kova-store/browser` with SPA fallback routing preconfigured for:

- **Vercel** (`vercel.json`): Import the repository — Vercel auto-detects `npm run build` and `dist/kova-store/browser`.
- **Cloudflare Pages** (`public/_redirects`): Set Build command to `npm run build` and Build output directory to `dist/kova-store/browser`.
- **Netlify** (`netlify.toml`): Connect the repository — Netlify reads build command, publish directory, and SPA redirect rules automatically.

