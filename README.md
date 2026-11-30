# Fundr

**Back the ideas you believe in.** Live at **[fundr-three.vercel.app](https://fundr-three.vercel.app)**.

Fundr is a crowdfunding playground. Browse small creative projects, pledge to the ones you love and watch the progress bar move, or launch your own campaign in under a minute. **Pledges are simulated**: no card is ever asked for and no real money moves.

Originally built in 2022 as an Express + Handlebars + Sequelize/MySQL MVC bootcamp project. Rebuilt in 2026 as a server-rendered React app that is accessible by default, works without JavaScript and runs with zero setup.

![React Router 8](https://img.shields.io/badge/React_Router-8-black?style=for-the-badge&logo=reactrouter) ![React 19](https://img.shields.io/badge/React-19.3-black?style=for-the-badge&logo=react) ![TypeScript 7](https://img.shields.io/badge/TypeScript-7_strict-black?style=for-the-badge&logo=typescript) ![Vite 8](https://img.shields.io/badge/Vite-8-black?style=for-the-badge&logo=vite) ![Postgres](https://img.shields.io/badge/Postgres-Drizzle_+_PGlite-black?style=for-the-badge&logo=postgresql) ![WCAG 2.2 AA](https://img.shields.io/badge/WCAG-2.2_AA-0a6447?style=for-the-badge)

| Light                                                 | Dark                                                |
| ----------------------------------------------------- | --------------------------------------------------- |
| ![Discover, light](docs/screenshots/home-light.png)   | ![Discover, dark](docs/screenshots/home-dark.png)   |
| ![Project, light](docs/screenshots/project-light.png) | ![Project, dark](docs/screenshots/project-dark.png) |

<details>
<summary>More screenshots: profile, pledge validation, mobile</summary>

![Profile with the launch form](docs/screenshots/profile.png)
![Pledge form with an error summary](docs/screenshots/validation.png)
<img alt="Discover page on a 320px phone, dark" src="docs/screenshots/mobile-home-dark.png" width="320">

</details>

## Quick start

```sh
git clone https://github.com/leoelicos/fundr.git
cd fundr
npm install
npm run dev
```

Open http://localhost:5173. No MySQL install and no `.env` needed: without `DATABASE_URL` the app runs [PGlite](https://pglite.dev) (real Postgres compiled to WASM) in-process, then migrates and seeds demo campaigns on first boot, including the three 2022 originals.

Demo account (demo mode only): `sal@example.com` / `password12345`. Copy `.env.example` to `.env` to keep data between restarts.

## Features

- **Discover**: every campaign with funding progress, backers and time left. Search (names, taglines, descriptions, creators), filter by category and live/ended, and sort by trending, newest, most funded or ending soon. Filters live in the URL, so results are shareable.
- **Project pages**: the story, creator, funding facts and every backer with their message.
- **Pledge** (simulated): pick $10–$250 or type any whole-dollar amount up to $10,000, add an optional message, and it appears instantly with a little confetti. You can't back your own project or an ended campaign.
- **Launch**: name, tagline, description, category, goal ($100–$1,000,000) and a 7–90 day campaign. Only the creator can delete a project (with a confirm dialog).
- **My Fundr**: your stats, your campaigns with progress, and everything you've backed.
- **Accounts**: sign up with name, email and password; emails are unique case-insensitively; passwords are 8+ characters and hashed with scrypt.
- **Themes**: light, dark or system, remembered in a cookie so the server renders the right one with no flash.
- **Read-only JSON API**: `GET /api/projects` (same `q`, `category`, `status`, `sort` params as the page) and `GET /api/projects/:id`. `GET /healthz` checks the database.

## Stack: before and after

|               | 2022                                  | 2026                                                                                                                          |
| ------------- | ------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Framework     | Express 4 + express-handlebars        | React Router 8 framework mode (SSR, loaders/actions, middleware), React 19.3                                                  |
| Language      | JavaScript                            | TypeScript 7, `strict` + `noUncheckedIndexedAccess` + `exactOptionalPropertyTypes`                                            |
| Build         | none                                  | Vite 8                                                                                                                        |
| Database      | MySQL via Sequelize 6 (JawsDB/Heroku) | Postgres via Drizzle ORM with SQL migrations; PGlite for dev/test/demo, `pg` in production                                    |
| Data model    | users, projects (`needed_funding`)    | users, projects (goal, category, deadline), pledges; totals computed in SQL                                                   |
| Sessions      | express-session in a MySQL table      | Signed, HttpOnly, SameSite cookie session; per-request user via middleware                                                    |
| Passwords     | bcrypt (native addon)                 | Node's built-in scrypt, timing-safe compare                                                                                   |
| Validation    | Sequelize `len` on password only      | Zod 4 schemas for every form, validated on the server                                                                         |
| Client JS     | 3 hand-written DOM scripts            | Progressive enhancement; every form works with JS off                                                                         |
| CSS           | one stylesheet                        | Native CSS: cascade layers, `light-dark()` tokens, `oklch()` generative covers, container queries, `:has()`, view transitions |
| Lint / format | ESLint 8 + Prettier 2                 | oxlint (React, jsx-a11y, TypeScript, unicorn, import, vitest) + oxfmt                                                         |
| Tests         | none                                  | Vitest unit tests + Playwright end-to-end with axe-core                                                                       |
| CI / hosting  | none / Heroku (gone)                  | GitHub Actions / Vercel + Neon                                                                                                |

## Accessibility

Target: **WCAG 2.2 AA**, and AAA (7:1) for body and secondary text in both themes. See [`/accessibility`](app/routes/accessibility.tsx) for the public statement.

- Landmarks, a skip link, one `h1` per page; focus moves to the new heading after client-side navigation and the title is announced.
- Funding progress is always written out as text. The bar is decorative, so nothing depends on colour or shape.
- Whole-card click targets with only the title link in the accessibility tree.
- Forms: visible labels, hints wired with `aria-describedby`, inline errors plus a focused error summary linking to each field, values preserved on error.
- Pledge amounts are a native radio group (arrow keys work), and the custom amount accepts `$1,234` style input.
- Delete confirmation uses the native `<dialog>` (focus trap, Esc, focus return).
- Notifications live in a persistent `role="status"` region, are dismissable and pause on hover/focus; confetti is decorative and hidden from assistive tech.
- Visible focus rings, 24px+ targets, forced-colours support; `prefers-reduced-motion` turns off every animation.
- Contrast is enforced in code: `tests/unit/contrast.test.ts` checks every token pair in light and dark.
- axe-core runs on every page (light + dark, signed-in, error states, open dialog) in CI, and again at 320px.
- Reflow (WCAG 1.4.10) is tested at 320, 360, 390, 768, 1024 and 1280px, including long unbroken names, titles, URLs and pledge messages.

## Scripts

| Script                | What it does                                                     |
| --------------------- | ---------------------------------------------------------------- |
| `npm run dev`         | Dev server with HMR                                              |
| `npm run build`       | Production build to `build/`                                     |
| `npm start`           | Serve the production build (`PORT`, default 3000)                |
| `npm run typecheck`   | Generate route types, then `tsc`                                 |
| `npm run lint`        | oxlint                                                           |
| `npm run format`      | oxfmt (write); `format:check` to verify                          |
| `npm test`            | Vitest unit tests (data layer runs against in-memory PGlite)     |
| `npm run test:e2e`    | Playwright + axe (builds and starts the app itself on port 4621) |
| `npm run check`       | typecheck + lint + format check + unit tests                     |
| `npm run db:generate` | Generate a SQL migration from `app/lib/schema.ts` (drizzle-kit)  |
| `npm run db:migrate`  | Apply migrations to `DATABASE_URL` or `PGLITE_DIR`               |
| `npm run db:seed`     | Migrate, then seed demo campaigns if the DB is empty             |

First-time Playwright setup: `npx playwright install chromium`.

## Environment

| Variable         | Required                  | Purpose                                                  |
| ---------------- | ------------------------- | -------------------------------------------------------- |
| `DATABASE_URL`   | Production                | Postgres connection string (Neon, Supabase, local...)    |
| `SESSION_SECRET` | Production with a real DB | Signs the session cookie                                 |
| `PGLITE_DIR`     | No                        | Persist the PGlite demo DB to a folder instead of memory |

## Deploy

Any Node 24 host works: `npm run build && npm start`.

**First boot needs no manual step.** On its first request each server instance runs `bootstrapDatabase`: inside one transaction holding a Postgres advisory lock it applies pending migrations and seeds demo campaigns if the database is empty. Concurrent cold starts wait on the lock and find nothing to do. Against a real database the seeded creator accounts get a random password nobody knows, so their projects can't be deleted by visitors; the public demo password only exists in demo mode.

**Production (Vercel + Neon)**: the `fundr` Vercel project (team `leoelicos-projects`) is connected to this repo with Vercel's zero-config React Router support. `main` deploys to [fundr-three.vercel.app](https://fundr-three.vercel.app); every PR gets a preview. Functions run in Sydney (`syd1`, see `vercel.json`) next to a free Neon Postgres project (`fundr`, AWS `ap-southeast-2`) via its pooled connection string.

| Environment | `DATABASE_URL`            | `SESSION_SECRET` |
| ----------- | ------------------------- | ---------------- |
| Production  | Neon `fundr` (pooled)     | set (sensitive)  |
| Preview     | unset: demo mode (PGlite) | per-instance     |

Previews deliberately run in demo mode, so test sign-ups never touch production data. Each serverless preview instance has its own in-memory database.

## Project layout

```
app/
  root.tsx            document shell, middleware (user + security headers), error boundary
  routes.ts           route config
  routes/             pages, actions, the JSON API and /healthz
  components/         header, project cards, funding bar, forms, dialog, toasts, theme switch
  lib/                schema, queries, sessions, validation, filters, migrations, seed data
  styles/             tokens, base, layout, components, motion (cascade layers)
drizzle/              generated SQL migrations
scripts/              migrate + seed CLIs
tests/unit/           Vitest
tests/e2e/            Playwright + axe
```

## Credits

- Original bootcamp project and seed projects by Leo Wong, 2022, adapted from BCS resources.
- Fonts: Bricolage Grotesque, Inter, JetBrains Mono via Fontsource (SIL OFL).

## License

&copy; Leo Wong <leoelicos@gmail.com>. Licensed under the [MIT License](./LICENSE).
