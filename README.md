# CSAA · Community Services Atlas Dashboard

A living atlas of community care across First Nations and partner organizations.

Built with **Next.js 14 App Router · TypeScript · Tailwind · Prisma · NextAuth · SQLite (local) / Postgres (Vercel)**.

## Features

**Public site**
- Searchable, filterable directory of 114+ communities and organizations
- Filters by sacred direction, service pillar, population, sub-region, org type, programming
- Sort by name / population / documentation completeness
- Grid + list views with sharable URL state
- Per-community detail page with all services, contacts, and metadata

**Admin CMS** (`/admin`)
- Single-admin login (credentials in `.env`)
- Dashboard with stats and recent edits
- List view with search and status filters
- Full create / edit / delete for communities
- Structured contact (staff) management — add/remove rows
- Hero image upload (local fs in dev, Vercel Blob in prod)
- Draft / Published status toggle
- Audit log of all admin actions

## Run locally

```bash
npm install
cp .env.example .env       # adjust ADMIN_PASSWORD if you want
npm run db:push            # creates dev.db
npm run db:seed            # imports data/communities-final.json
npm run dev                # http://localhost:3000
```

Sign in at `/admin/login` with the credentials from `.env`
(default: `admin@csaa.local` / `changeme`).

## Project layout

```
src/
  app/
    page.tsx                        # public atlas
    community/[slug]/page.tsx       # public detail
    admin/                          # CMS (auth-gated)
      layout.tsx
      page.tsx
      login/page.tsx
      communities/
        page.tsx
        new/page.tsx
        [id]/page.tsx
      audit/page.tsx
    api/
      auth/[...nextauth]/route.ts   # NextAuth handler
      admin/
        communities/route.ts        # GET, POST
        communities/[id]/route.ts   # GET, PUT, DELETE
        uploads/route.ts            # image upload
  components/                       # AtlasShell, CommunityCard, CommunityForm, etc.
  lib/
    prisma.ts                       # singleton client
    auth.ts                         # NextAuth options + requireAdmin guard
    domain.ts                       # pillars, regions, slugify
    validation.ts                   # zod schemas
prisma/
  schema.prisma
  seed.ts                           # imports JSON into DB
data/                               # source JSON (kept for reseeds)
legacy/                             # original static HTML/JSX (reference only)
```

## Deploy to Vercel

1. **Push this repo to GitHub** (already pointed at `Jamie8788/CSAA-Dashboard`).
2. **Import on Vercel** (`vercel.com/new` → pick the repo).
3. **Add a Postgres database**: in the Vercel dashboard go to *Storage* → *Create Database* → *Postgres*. Vercel will auto-add `DATABASE_URL` (and `POSTGRES_*`) env vars.
4. **Switch Prisma to Postgres**: change the `provider` in `prisma/schema.prisma` from `sqlite` to `postgresql`, then commit + push:
   ```prisma
   datasource db {
     provider = "postgresql"
     url      = env("DATABASE_URL")
   }
   ```
5. **Set environment variables** on Vercel (Settings → Environment Variables):
   - `NEXTAUTH_SECRET` — generate with `openssl rand -hex 32`
   - `NEXTAUTH_URL` — your Vercel deployment URL (e.g. `https://csaa-dashboard.vercel.app`)
   - `ADMIN_EMAIL` — your admin email
   - `ADMIN_PASSWORD` — a strong password
6. **Add Blob storage** (for image uploads): *Storage* → *Create Database* → *Blob*. This auto-adds `BLOB_READ_WRITE_TOKEN`.
7. **First deploy**: Vercel runs `npm run build` which calls `prisma generate && next build`.
8. **Seed the production DB**: from your local machine, with the production `DATABASE_URL` exported, run:
   ```bash
   DATABASE_URL="<vercel-postgres-url>" npm run db:push
   DATABASE_URL="<vercel-postgres-url>" npm run db:seed
   ```

Done. Visit your deployment, go to `/admin/login`, sign in.

## Notes

- `legacy/` contains the original prototype (static HTML + Babel JSX) for reference. It's not part of the build.
- `data/communities-final.json` is the source of truth for seeding. Edits made in the CMS go to the DB only — to migrate them back into JSON, write an export script.
- `prisma/dev.db` is git-ignored — the local SQLite DB is created on `npm run db:push`.
- Image uploads in dev land in `public/uploads/` (also git-ignored). On Vercel they go to Blob storage.
