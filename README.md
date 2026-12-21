# Spielbridge

Website and backend for Spielbridge: helping Indian footballers (18+) study in Germany and join an amateur club in Berlin.

## What's inside

| Part | What it does |
| --- | --- |
| Player accounts | Sign up (18+ and privacy consent required), email confirmation, log in |
| Player dashboard | Football, education and plan profile; document uploads (private); buy the €99 Pathway Plan; download or delete all data (GDPR) |
| Payments | Stripe Checkout + webhook marks orders paid and moves the player to the `paid` stage |
| Emails | Welcome, payment receipt, enquiry reply, and alerts to founders (Resend) |
| Admin (founders) | Player list filtered by stage, player detail with documents, payments, notes and stage changes, open enquiries, revenue |
| Catalogue | Berlin clubs and study programmes, stored in the database, imported from CSV |
| Public pages | Home, programmes, clubs, contact form, privacy, Impressum (legal texts are placeholders) |

Tech: Next.js 16 (App Router) · Supabase (Postgres, Auth, Storage; EU Frankfurt) · Stripe · Resend · Vercel.

## Pipeline stages

`enquiry → paid → plan_sent → applying → enrolled → club_matched` (or `closed`). Payment moves a player to `paid` automatically; founders change the rest in the admin.

## Setup (about 30 minutes)

1. **Supabase**: create a project in region *EU Central (Frankfurt)*. In *SQL Editor*, run `supabase/migrations/0001_init.sql`.
   In *Authentication → URL Configuration*, set Site URL to your domain and add `https://<domain>/auth/confirm` as a redirect URL.
2. **Stripe**: get the secret key. Add a webhook endpoint `https://<domain>/api/stripe/webhook` for
   `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`, `charge.refunded`, and copy its signing secret.
3. **Resend**: verify your domain and create an API key.
4. Copy `.env.example` to `.env.local` and fill in the values. On Vercel, add the same values under *Settings → Environment Variables*.
5. **Make yourself admin**: sign up on the site, then in Supabase SQL Editor run
   `update public.profiles set role = 'admin' where email = 'you@example.com';`
6. **Import catalogue**: fill `data/clubs.template.csv` / `data/programmes.template.csv` and run
   `node --env-file=.env.local scripts/import-catalogue.mjs clubs data/clubs.csv`.

## Local development

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # production build check
```

Without `RESEND_API_KEY`, emails are printed to the console instead of being sent.

## Before launch (not code)

- Register the business, then fill in `/impressum` and a proper `/privacy` policy.
- Get legal advice on immigration-advice rules before selling the Pathway Plan.
