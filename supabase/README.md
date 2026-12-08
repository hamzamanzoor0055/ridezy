# Supabase Database Setup

This folder contains the SQL scripts needed to set up the Ridezy backend in Supabase. Both scripts are safe to re-run.

## Step-by-Step Setup

1. Open your project in the [Supabase Dashboard](https://supabase.com/dashboard).
2. In the left sidebar, go to **SQL Editor** and click **New query**.
3. Open [`schema.sql`](./schema.sql), copy its entire contents, paste into the SQL Editor, and click **Run**.
   - This creates the `profiles`, `rides`, `bookings`, and `messages` tables, indexes, sign-up trigger, RPC functions, and enables Supabase Realtime on `public.messages`.
4. Open a second **New query** in the SQL Editor.
5. Open [`rls_policies.sql`](./rls_policies.sql), copy its entire contents, paste into the SQL Editor, and click **Run**.
   - This sets up column-level privacy on `profiles`, enables Row Level Security (RLS) on all tables, applies table/column grants and policies, and reloads the PostgREST schema cache.
   - For incremental upgrades on an existing database, run the numbered idempotent scripts inside [`migrations/`](./migrations/) in order.
6. In **Project Settings → API**, copy your **Project URL** and **anon public key** into a `.env` file at the root of the repo (see [`.env.example`](../.env.example)):
   ```env
   VITE_SUPABASE_URL=your-project-url
   VITE_SUPABASE_ANON_KEY=your-anon-key
   ```
