# BioTap

Daily 3D globe natural-science game. Read a bare physical planet, place a pin, and learn why a species lives where it does.

## Play

```bash
npm install
npm run dev
```

The app works offline with localStorage. Set `NEXT_PUBLIC_CONVEX_URL` to sync runs and atlas entries to Convex. Seed species and daily puzzles with `CONVEX_DEPLOY_KEY` because those writes are internal Convex mutations.

## Scripts

- `npm run dev` — local Next.js
- `npm test` — Vitest domain and catalog tests
- `npm run typecheck` — app + Convex TypeScript
- `npm run lint` — ESLint
- `npm run build` — production build
