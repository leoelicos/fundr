# AGENTS.md

Guidance for AI coding agents (and humans) working on Fundr.

## What this is

A crowdfunding playground: discover projects, make **simulated** pledges, launch your own. React Router 8 framework mode (SSR), React 19, strict TypeScript, Drizzle ORM on Postgres (PGlite in dev/test/preview, Neon in production), deployed on Vercel.

## Ground rules

- **No real money, ever.** Pledges are rows in the database. Do not add a payment provider, card fields or paid services. If payments are ever wanted, use Stripe test mode only, and ask first.
- **Never print or commit secrets.** `DATABASE_URL` and `SESSION_SECRET` live in Vercel as sensitive production variables. `.env*` is git-ignored.
- **Progressive enhancement.** Every form must work with JavaScript disabled (there is an e2e test for this). Use `<Form method="post">` + actions, not client-only fetches.
- **Accessibility is a requirement, not a nice-to-have**: WCAG 2.2 AA, 320px reflow, visible focus, 24px targets, text equivalents for anything visual (the funding bar is `aria-hidden` because the numbers are always written out).
- Keep colours in `app/styles/tokens.css` using `--name: light-dark(#light, #dark);` so `tests/unit/contrast.test.ts` can check them. Add any new text/background pair to that test.

## Commands

```sh
npm install
npm run dev          # http://localhost:5173, in-memory PGlite, seeded
npm run check        # typecheck + lint + format:check + unit tests
npm run test:e2e     # builds, serves on :4621, runs Playwright + axe
npm run format       # oxfmt write
```

Run `npm run check` and `npm run test:e2e` before opening a PR; CI runs both.

## Data changes

1. Edit `app/lib/schema.ts`.
2. `npm run db:generate -- --name <change>` to create a SQL file in `drizzle/`.
3. Commit the SQL. Migrations are inlined at build time (`app/lib/migrations.server.ts`) and applied automatically on first request by `bootstrapDatabase` under an advisory lock. Never edit an applied migration; add a new one.
4. Update `app/lib/seed-data.ts` if seed rows need the new column.

Money is whole dollars in `integer` columns. Totals (raised, backers) are computed in SQL in `queries.server.ts`; don't denormalise them.

## Layout

- `app/routes/*`: one file per route (loader/action/component). Route config in `app/routes.ts`.
- `app/lib/*.server.ts`: server-only (DB, sessions, passwords). Don't import these from components except `import type`.
- `app/lib/text.ts`, `filters.ts`, `validation.ts`, `categories.ts`: shared pure helpers; unit-test them.
- `tests/unit`: Vitest (queries run against in-memory PGlite). `tests/e2e`: Playwright with axe helpers in `helpers.ts`.

## Testing notes

- e2e tests share one server and database; use `uniqueName()` and clean up anything that changes seeded listings.
- Wait for hydration (`waitUntil: 'networkidle'`) before testing JS-only behaviour such as the auto-submitting sort select or theme switch, and wait for route focus on the new `h1` before keyboard interaction after a client-side navigation.
