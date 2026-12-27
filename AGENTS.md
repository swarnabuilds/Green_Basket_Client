<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Project overview

- GreenBasket client (frontend only): Next.js 16 App Router + React 19 + TypeScript (strict), Tailwind CSS v4, shadcn/ui, Better Auth, MongoDB. Not a monorepo.
- Auth/session runs in this app (Better Auth + MongoDB). Catalog/dashboard/order data comes from a separate GreenBasket backend API via `src/lib/api-client.ts` (`NEXT_PUBLIC_API_URL`, default `http://localhost:5000`, requests use `credentials: "include"` and `cache: "no-store"`).
- Key areas: routes in `src/app` (`shop`, `product/[id]`, `cart`, `checkout/*`, `dashboard`, auth pages); role UIs in `src/components/{customer,manager,admin}`; backend API modules in `src/lib/*-api.ts`.

## Commands

- Use npm (`package-lock.json` is the lockfile).
- `npm run dev`, `npm run build`, `npm run start`, `npm run lint` (`lint` runs `eslint`).
- No test suite or `typecheck` script. Use `npx tsc --noEmit` for a focused typecheck (Next.js build also typechecks).
- After `next build`, generated route types under `.next/types` are referenced by `tsconfig.json`; `LayoutProps<"/">` in `src/app/layout.tsx` is a globally generated type, not an import.

## Toolchain quirks

- `next.config.ts` enables `reactCompiler: true` and registers Tailwind v4 via a Turbopack loader rule for `*.css` (`@tailwindcss/turbopack`). Keep CSS processed through this rule.
- Tailwind v4 is CSS-first: no `tailwind.config.*`; theme tokens live in `src/app/globals.css` (`@theme inline`, `:root`, `.dark`).
- shadcn is configured in `components.json` (style `base-nova`, `@base-ui/react` primitives, not Radix). UI components live in `src/components/ui`; aliases are defined in `components.json`.
- `src/lib/utils.ts` only re-exports `cn` from the `cn` npm package; import `cn` from `cn` or `@/lib/utils`.
- Path alias `@/*` maps to `src/*`.
- `README.md` is default create-next-app boilerplate; do not treat it as project-specific source of truth.

## Auth & environment

- Better Auth server: `src/lib/auth.ts`; client: `src/lib/auth-client.ts` (`baseURL` uses `NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"`); route handler: `src/app/api/auth/[...all]/route.ts` (`toNextJsHandler(auth)`).
- Env vars used by code (`.env*` is gitignored): `MONGO_URI`, `MONGO_DB_NAME` (optional, defaults to `GreenBasket`), `BETTER_AUTH_URL`, `BETTER_AUTH_SECRET`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_API_URL`.
- MongoDB uses `mongodbAdapter(db, { client })`; DB name is `MONGO_DB_NAME` or `GreenBasket` (not derived from `MONGO_URI`).
- Auth domain rules in `src/lib/auth.ts`: signup role is validated to `customer` or `seller`; seller signup auto-creates a `stores` record; deactivated users (`active === false`) are blocked at session creation; password reset has no mail provider and logs the reset link to the server console.

## Generated / injected content

- The `nextjs-agent-rules` and `nextjs-agent-upgrade` blocks above are written by `next dev` (see `node_modules/next/dist/server/lib/generate-agent-files.js`). Do not delete them; commit them to keep the tree clean.
- `next-env.d.ts` is gitignored and generated; `.next/` and `*.tsbuildinfo` are generated/ignored.
