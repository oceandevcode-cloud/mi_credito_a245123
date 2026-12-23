<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

# MiCrédito — Agent Guide

MiCrédito is a credit portfolio app for Mexico: clients, credit requests, credits, installments, payments, promoters, banks and products. UI copy is Spanish (es-MX), money is MXN. Roles: `manager` (whole portfolio) and `promoter` (own promoter + bank scope).

**Stack:** Next.js 16.5 (App Router) · React 19 · TypeScript (strict) · Supabase (Postgres, Auth, RLS) via `@supabase/ssr` · npm · `node:test`. The current app is a client-side demo backed by fixtures in `data/`; Supabase is the planned backend.

## 1. How we work

- **Look it up when unsure.** For Next.js APIs read the version-matched docs in `node_modules/next/dist/docs/` (index: `llms.txt`). For Supabase load the `supabase` skill and check the current docs; both change often.
- **Explore before building.** Reuse what exists before creating something new (section 3).
- **Keep changes focused.** Don't mix refactors with behavior changes or rewrite unrelated code.
- **Commit as you go, in small steps.** One logical change per commit; don't batch unrelated work or leave finished work uncommitted for long. See section 10.
- **Ask first** before adding a heavy dependency, changing the data model, or running commands against a linked/remote Supabase project.
- These conventions apply to new code. If you touch legacy code, improve it only as far as the task requires.

## 2. Commands

| Task | Command |
| --- | --- |
| Install | `npm install` (`npm ci` when `package-lock.json` exists) |
| Dev server | `npm run dev` → http://localhost:3000 |
| Build / serve | `npm run build` · `npm run start` |
| Unit tests | `npm test` (`node --test`) |
| Type check | `npm run typecheck` (`tsc --noEmit`) |
| Lint | `npm run lint` (`eslint .`) |
| Local Supabase | `npx supabase start` · `npx supabase db reset` · `npx supabase test db` |
| DB types | `npx supabase gen types typescript --local > lib/database.types.ts` |

If a command is missing, add the script as part of the task. Don't guess Supabase CLI flags — use `--help`.

## 3. Folder structure

```text
app/                          # Next.js routes (URL segments only)
  layout.tsx  globals.css     # root layout, global styles and design tokens
  (auth)/login/page.tsx       # public pages
  (app)/                      # authenticated area
    layout.tsx                # app shell (sidebar + topbar)
    page.tsx                  # portfolio
    clients/page.tsx          # client directory
    clients/[id]/page.tsx     # client detail: current credit, payments and credit history
    requests/page.tsx         # pending credit requests / activation
    payments/page.tsx         # registered payments
    promoters/page.tsx
    products/page.tsx
    banks/page.tsx
    <section>/actions.ts      # Server Actions for that section
  api/                        # HTTP endpoints (Route Handlers)
    <resource>/route.ts
components/
  common/                     # shared across sections → suffix "Common"
    CardCommon.tsx
    ButtonCommon.tsx
  clients/                    # section-specific components
    ClientCard.tsx
  credits/  payments/  promoters/  products/  banks/  layout/
hooks/
  common/                     # shared hooks, e.g. useDebouncedValue.ts
  clients/                    # section hooks, e.g. useClientFilters.ts
constants/
  common/                     # shared constants, e.g. status.ts
  clients/                    # section constants, e.g. clientLabels.ts
utils/
  common/                     # shared helpers, e.g. formatCurrency.ts
  credits/                    # section helpers, e.g. creditMath.ts
types/                        # shared TypeScript types, e.g. credit.ts, roles.ts
data/                         # demo fixtures (banks, products, sample credits)
lib/
  supabase/                   # client.ts, server.ts, proxy.ts
  data/                       # Data Access Layer (server-only)
  env.ts                      # environment access
  database.types.ts           # generated — don't edit by hand
proxy.ts                      # Next 16 Proxy (session refresh + redirects)
supabase/
  migrations/                 # schema source of truth
  tests/                      # pgTAP RLS tests
  seed.sql                    # synthetic local data
tests/                        # unit tests
```

**Where does a file go?**

- **Pages** live in `app/` as `page.tsx` files. Keep them thin: they fetch data and compose components, not big JSX blocks.
- **Routes / endpoints** live in `app/api/<resource>/route.ts`. Use them for webhooks or external APIs; internal mutations are Server Actions (`actions.ts` next to the page).
- **Section vs common:** if code belongs to one section, put it in that section's folder (`components/clients/`, `hooks/clients/`, `constants/clients/`, `utils/credits/`). If it is generic or used by two or more sections, put it in `common/`.
  - Common component: `components/common/CardCommon.tsx` (suffix `Common`).
  - Section component: `components/clients/ClientCard.tsx`.
  - When in doubt, start in the section; promote to `common/` when a second section needs it.
- Hooks: `useSomething.ts` (`useClientFilters.ts`, `useDebouncedValue.ts`).
- Utils: camelCase files with small pure functions (`formatCurrency.ts`, `creditMath.ts`).
- Constants: camelCase files (`creditStatus.ts`), values in `UPPER_SNAKE_CASE` (`STATUS_LABELS`).
- Types: shared domain types live in `types/<domain>.ts` (`credit.ts`, `roles.ts`); import them with `import type`.
- Demo data: current fixtures live in `data/` (`demoData.ts`, `sampleCredits.ts`). When Supabase is wired, components read from `lib/data/` instead of importing fixtures directly.

## 4. Components & naming

- **Build with components.** If a piece of UI repeats, will repeat, or is more than trivial markup, make it a component. Prefer many small components over one large page file.
- **Check before creating.** Before writing a new component, look in:
  1. The route you are working on (`app/(app)/<section>/`) and its `actions.ts`.
  2. The section's folder (`components/<section>/`, `hooks/<section>/`, `utils/<section>/`).
  3. `components/common/`.
  If something already covers the need, reuse or extend it (add a prop or variant) instead of duplicating. If a section component is needed by another section, move it to `common/` and rename it with the `Common` suffix.
- **Components:** one component per file, PascalCase, named export, typed props. Default exports only where Next.js requires them (`page`, `layout`, `loading`, `error`, `not-found`, `proxy`).
- **Server vs Client:** Server Components by default. Add `'use client'` only to the smallest leaf that needs state, effects, events or browser APIs.
- **Composition over flags:** avoid stacking boolean props (`isPrimary`, `isLarge`, `hasIcon`); prefer composition, children or variants. Load `vercel-composition-patterns` when designing a reusable component.
- **Naming (important):**
  - Identifiers in **English**, descriptive and pronounceable. No cryptic or single-letter names (`x`, `y`, `z`, `a`, `b`, `tmp`, `aux`, `data2`) and no vague names (`data`, `item`, `stuff`) when a real name exists: `client`, `credit`, `pendingAmount`, `dueDate`, `paymentTotal`.
  - Only allow short names for idiomatic loop counters (`index`, `i`) and catch variables (`error`). Booleans read as `isOverdue`, `hasPayments`, `canActivate`.
  - Functions start with a verb: `calculateInstallment`, `formatCurrency`, `getVisibleSections`.
  - UI copy in Spanish; code, identifiers, comments and commits in English.
- Avoid comments that restate the code; comment the *why* when it isn't obvious.

## 5. React & Next.js basics

- App Router only. Data fetching in Server Components; mutations through Server Actions; `next/link` and `next/image`.
- Request APIs are async: `await params`, `await searchParams`, `await cookies()`, `await headers()`.
- Server Actions are public endpoints: authenticate, authorize and validate inside each action — hiding the form in the UI is not security.
- Don't fetch initial data in `useEffect`; let the server component pass it as props.
- Handle loading, empty and error states. Cache Components (`cacheComponents`, `'use cache'`) are opt-in: don't enable them without agreement; read the bundled caching docs first.
- Performance: load `vercel-react-best-practices` when writing or reviewing data fetching, lists or bundles. Don't optimize blindly; `next-performance` and `next-bundle-optimizer` are for when something is actually slow.

## 6. UI & design

- **Direction:** modern, clean and trustworthy for a Mexican lending team — professional but warm, and comfortable on a phone (promoters use it in the field). Avoid generic AI-template looks (default SaaS cards, purple gradients, random glassmorphism).
- **Always responsive on mobile — every screen, without exception:** promoters use the app in the field, so every page, section, form, table, dialog and state (empty, error, loading) must work on a phone from the start, not as a later fix. Build mobile-first and verify each screen at ~390 px wide:
  - No horizontal page overflow; content fits the viewport.
  - Navigation reachable via the mobile menu/drawer (Escape closes it and returns focus).
  - Tables adapt (labeled cards on narrow screens or scroll contained inside their panel, never the whole page).
  - Touch targets ≥ 44 px, readable text, forms usable in one column and dialogs/modals fit the viewport.
  - A screen that only works on desktop or tablet is not finished.
- **Before designing or redesigning**, load `frontend-design` and produce a short plan first: palette (4–6 named colors), typography, layout sketch and principles. Get approval on the direction before touching many screens. Use only this one direction skill to avoid conflicting taste rules.
- **Design tokens live in `app/globals.css`** as CSS variables (`--color-*`, `--space-*`, `--radius-*`, `--font-*`). Components consume tokens; avoid hardcoded hex values and one-off spacing.
- **Review before shipping UI:** load `web-design-guidelines` and fix the `file:line` findings it reports (accessibility, focus states, labels, contrast, motion, touch targets).
- Minimum quality bar: visible keyboard focus, real labels on inputs (not placeholder-only), `aria-label` on icon buttons, disabled/pending states, `prefers-reduced-motion` respected, realistic Spanish/MXN copy (no Lorem ipsum), and **mobile responsiveness verified at ~390 px with zero horizontal overflow**.
- Redesign one section at a time, verify in the browser (desktop and ~390 px mobile) before committing, then move to the next. Include the mobile check in any UI task's definition of done.

## 7. Supabase basics

- **Clients:** `lib/supabase/client.ts` (browser) and `lib/supabase/server.ts` (server, new client per request). Env vars: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`; secrets are never `NEXT_PUBLIC_`.
- **Sessions:** `proxy.ts` + `lib/supabase/proxy.ts` refresh the session with `supabase.auth.getClaims()`. Authorize with `getClaims()`; never trust `getSession()` on the server. Proxy redirects are only a first pass — re-check auth in data functions and actions.
- **Data access:** `lib/data/` is the only place calling `supabase.from(...)` / `.rpc(...)` (`import 'server-only'`). Each function authenticates, authorizes and returns only the fields the UI needs.
- **Database:** changes go through migrations in `supabase/migrations/` (`npx supabase migration new <name>`), never by hand on a shared project. RLS is enabled on every table in `public` with explicit grants and one policy per operation. Load `supabase-postgres-best-practices` before writing schema, SQL or policies, and add pgTAP tests in `supabase/tests/` for new tables.
- **Types:** money `numeric(12,2)`; calendar dates `date`; timestamps `timestamptz`. Regenerate `lib/database.types.ts` after migrations and commit it with the migration.
- **Mutations:** balance-changing operations (e.g. payments) run in one Postgres function via `.rpc()`, with authorization inside the function.
- **PII:** CURP, phone, address and postal code are never logged, never sent to analytics, and never shipped raw to Client Components. Seed data is synthetic.

## 8. Domain rules (MiCrédito)

- **Money:** `numeric(12,2)` in Postgres; once Supabase is wired use integer cents in TypeScript. The demo utilities work in MXN currency units rounded to cents (`Math.round(value * 100) / 100`). Format with `Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' })`.
- **Installment:** principal × rate per thousand, rounded to cents.
- **Due dates:** advance by the product interval and move to the next business day (Mon–Fri, skipping holidays).
- **Status is derived, never stored:** `healthy` (Sano: balance 0, pending request, or due date today/later) and `overdue` (Mora: balance > 0 with due date before today). The amount to regularize is the pending installment for Mora and 0 for Sano; partial payments (incomplete installment or abono while in Mora) are derived from payments applied to the pending installment number.
- **Requests:** pending requests have no due date; activation sets the first due date from `max(startDate, today)`.
- **Payments:** pending amount for the next payment is `min(remainingInstallment ?? installment, balance)`; a payment never exceeds the balance.
- **Validators:** CURP `^[A-Z]{4}\d{6}[HM][A-Z]{5}[A-Z0-9]\d$`, phone 10 digits, postal code 5 digits — validate on the server and mirror in DB constraints.
- **Roles:** `manager` → all scope, activates credits, manages promoters; `promoter` → own scope, cannot activate credits. Scopes are enforced in the database (RLS), not only in the UI.

## 9. Installed skills

Skills live in `.agents/skills/` (locked in `skills-lock.json`) and are available automatically. Load the matching one by its exact ID when the task fits (in OpenCode: `skill` tool with `{ "id": "<id>" }`, or mention `@<id>` in the prompt). Don't edit `.agents/skills/`; update with `npx skills update`.

| Skill ID | Use when |
| --- | --- |
| `supabase` | Any Supabase work: Auth, SSR clients, cookies/session, CLI, migrations, RLS, Edge Functions, Realtime, Storage, debugging. |
| `supabase-postgres-best-practices` | Before creating or changing tables, SQL, migrations, RLS policies, indexes, DB functions, or diagnosing slow queries. |
| `vercel-react-best-practices` | Writing or reviewing React/Next.js code for performance (data fetching, rendering, bundle). |
| `vercel-composition-patterns` | Designing or refactoring reusable components, compound components, context providers. |
| `frontend-design` | New UI, visual direction, redesign or restyle — produces a design plan before code. |
| `web-design-guidelines` | Reviewing UI for accessibility, UX and interaction best practices (gives `file:line` findings). |
| `next-dev-loop` | Verifying a change at runtime in a running `npm run dev` (needs `agent-browser`). |
| `next-performance` | A route or request is slow — diagnose first. |
| `next-bundle-optimizer` | Auditing or reducing the client-side JavaScript of a route. |

## 10. Testing & git

- Business rules and bug fixes ship with `node:test` tests (`npm test`). New tables and policies ship with pgTAP tests (`npx supabase test db`).
- Before finishing, run what exists: `npm test`, `npm run typecheck`, `npm run lint`, `npm run build`; for UI changes, verify in the browser. Don't leave failing checks.
- **Small commits:** break work into small, focused commits — one logical change each (a single rule, fix, component, section or doc update). Don't wait until the end of a task to commit everything at once, and don't mix unrelated changes in the same commit. If a change grows too large, split it into a sequence of reviewable commits. Each commit should leave the project in a coherent state; run the relevant checks (`npm test`, `npm run typecheck`, `npm run lint`, `npm run build`) before committing.
- Commits: Conventional Commits in English (`feat:`, `fix:`, `refactor:`, `test:`, `docs:`, `chore:`, optional scope like `feat(credits): ...`).
- Never commit `.env*` (except `.env.example`), secrets, `.next/`, `node_modules/` or real client data. Commit `package-lock.json` and pin `@supabase/*` versions.
- Don't rewrite shared history or discard other people's uncommitted work. Don't hand-edit generated files (`lib/database.types.ts`, `.agents/skills/**`, the managed blocks at the top of this file).

## 11. Sources

- Next.js AI coding agents: https://nextjs.org/docs/app/guides/ai-agents · bundled docs: `node_modules/next/dist/docs/llms.txt`
- Next.js data security: https://nextjs.org/docs/app/guides/data-security · Server Actions: https://nextjs.org/docs/app/guides/server-actions
- Supabase SSR with Next.js: https://supabase.com/docs/guides/auth/server-side/nextjs
- Supabase Row Level Security: https://supabase.com/docs/guides/database/postgres/row-level-security
- Supabase migrations: https://supabase.com/docs/guides/local-development/overview · types: https://supabase.com/docs/guides/api/rest/generating-types
- AGENTS.md format: https://agents.md/ · OpenCode instructions: https://opencode.ai/docs/instructions/
