# Wallacea

Daily 3D globe natural-science game. Read a bare physical planet, place a pin, and learn why a species lives where it does.

Named for Wallacea, the island region between Asia and Australia, and for Alfred Russel Wallace, who founded biogeography.

## Play

```bash
npm install
npm run dev
```

The app works offline with localStorage. Set `NEXT_PUBLIC_CONVEX_URL` to sync runs and atlas entries to Convex. Seed species and daily puzzles with `CONVEX_DEPLOY_KEY` because those writes are internal Convex mutations.

## Production deploys

Vercel production builds run `scripts/vercel-build.mjs` (`vercel.json` `buildCommand`). That script deploys Convex functions first, then runs the idempotent catalog seed (`tsx scripts/seed-convex.ts`), then `npm run build` (Next.js plus the offline manifest). The seed upserts every catalog species and refreshes the daily-puzzle window. Days before 2027-01-01 stay on the previously published illustrated schedule, and the seed leaves an existing puzzle row for those dates unchanged. Preview and local builds skip Convex deploy and never touch production.

One-time setup: add `CONVEX_DEPLOY_KEY` to Vercel **Production** environment variables.

1. Open the Convex dashboard for production deployment `flexible-alligator-399`.
2. Go to Deployment Settings → Generate Production Deploy Key. Enable the `deployment:deploy` permission.
3. In Vercel, open the `biotap` project → Settings → Environment Variables. Create `CONVEX_DEPLOY_KEY`, paste the production deploy key, and enable **Production** only.

Until that key is present, production Vercel builds print a loud warning and still run the plain Next.js build so deploys are not blocked. After the key is added, a Convex deploy failure fails the Vercel build.

Keep `NEXT_PUBLIC_CONVEX_URL` pointed at `https://flexible-alligator-399.convex.cloud`.

## Scripts

- `npm run dev` — local Next.js
- `npm test` — Vitest domain and catalog tests
- `npm run typecheck` — app + Convex TypeScript
- `npm run lint` — ESLint
- `npm run build` — production build
- `npm run build:vercel` — Vercel build entry (Convex deploy and catalog seed on production when the key is set)
- `npm run convex:seed` — idempotent upsert of catalog species and the daily-puzzle window via `tsx`; requires `CONVEX_DEPLOY_KEY`
