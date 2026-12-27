# Review Bridge as installable packages — plan

> **Resuming this work? Start here.** Check the status table, read the wave you are
> on, run its "Verify" list on `main` to confirm the starting point is green, then
> continue. One wave = one PR (atomic commits inside), merged only after CI passes and
> the browser check is done. Never publish to npm without the owner: publishing
> needs their 2FA (see `docs/RELEASING.md`).

## Goal

Let someone take **only the Review Bridge** (pins, comments, the drawer, the agent
mentions) into **their own repository** with one command, without scaffolding a whole
Auis project and without Auis rewriting their app. Today `npx @auis/cli` can only
create a full new Auis project, and `npx @auis/cli doctor` only diagnoses.

The end state for a host app is a command along the lines of
`npx @auis/cli init --only review`, which writes a handful of reversible touch points
(one route file, two lines in the root layout, one dependency, `.gitignore` lines, a
manifest and a data folder) and nothing else.

## Status

| Wave | What | Status |
|---|---|---|
| 1 | `@auis/core` + `@auis/server` + `@auis/next` (server side): the 16 Review Bridge routes run behind one `handle(Request)` | **done** (2026-10-10) |
| 0 | Anchor-survival experiment on real apps (gate before wave 2) | **done** (2026-10-10): passed, see `docs/anchor-survival.md` |
| 2 | `@auis/ui`: the review chrome stops wearing the product's tokens; browser half of `@auis/next` | **done** (2026-10-11) |
| 3 | `auis init --only review` / `uninstall` + publishing the packages | **done** (2026-10-11): `@auis/core`, `server`, `ui`, `next` 0.1.0 and `@auis/cli` 0.3.0 on npm |
| 4a | `auis init` asks what to install: a module menu (`--only a,b`, `--yes`) that lists every module, with the reason each one cannot be picked yet; `doctor` prints the same list | **done** (2026-11-04); kit 0.2.0 and `@auis/cli` 0.4.0 on npm 2026-11-06 |
| 4b | The next installable module — see "What installs next" below | **design**, awaiting the owner's pick |
| 4+ | Shadow DOM, adapters beyond Next, the other bridges | not started |

Update this table in the same PR that moves a wave forward.

## Decisions (these override `~/.claude/plans/1-usar-alguns-componentes-sunny-deer.md`)

That earlier plan is the source for the package split and the host touch points. Where
the two disagree, this file wins:

- **No monorepo restructure, no `apps/demo`.** The Auis app stays at the repository
  root and consumes the packages from source. Nothing a current user sees moves.
- **The packages live in `kit/`, not `packages/`.** The published CLI (`@auis/cli`
  0.2.2) deletes the top-level `packages` folder from every scaffold
  (`PRUNE` in `packages/auis/src/create.mjs`) and downloads the template from `main`.
  Code under `packages/` would vanish from every new project. Moving the kit into
  `packages/` later requires narrowing `PRUNE` to `packages/auis`, publishing the CLI,
  and only then moving the folders.
- **Consumed through `tsconfig` paths, no workspaces.** Inside this repository
  `@auis/*` resolve to `kit/<name>/src` via `compilerOptions.paths` (Next/Turbopack) and
  `lib/__tests__/ts-extension-loader.mjs` (the Node test runner). Since wave 3 each
  `kit/*` has a `package.json` (`"type": "module"`, exports into `dist/`) for
  publishing; the app never reads `dist/`, and the tests ran unchanged with them.
- **The host's URL is `/api/review-bridge`, not `/api/auis`.** The earlier plan put the
  host route at `app/api/auis/[...auis]`. The chrome, the agents' prompts, the skills
  and the mention runner all call `/api/review-bridge`; moving the host's URL would
  have meant a client-side base path threaded through all of them for no gain. `init`
  writes `app/api/review-bridge/[...path]/route.ts`.
- **The public URL does not change.** The Auis app keeps serving
  `/api/review-bridge/*` (skills, the mention runner and every client call depend on
  it), now through a single catch-all route.

## The packages

| Package | Folder | Contains | May import |
|---|---|---|---|
| `@auis/core` | `kit/core` | Shared domain: comment types, agent identities and registry, agent runtime (ceilings, models), the `@`/`/` command parser, skills registry, reviewer handles | nothing outside itself (no `@/`, no `next`, no `react`, no `node:*`) |
| `@auis/server` | `kit/server` | Everything the Review Bridge does on the server: the doc store (disk driver), backups, images, sessions/roles, the mention trigger, the merge and reveal rules, the 16 handlers and the router behind `createReviewHandler(options) → handle(Request): Promise<Response>` | `@auis/core`, `node:*` |
| `@auis/next` | `kit/next` | `createReviewRoute(options)` → `{ GET, POST, PUT, PATCH, DELETE }` for a Next catch-all; `@auis/next/client`: `NextReviewRouter`, the router the chrome reads | `@auis/server`, `@auis/core`, `@auis/ui`, `next`, `react` |
| `@auis/ui` | `kit/ui` | The review chrome: pins, drawer, popovers, toolbar, chips, its own primitives, and its own scoped CSS | `@auis/core`, `react`, `react-dom`, `zustand`, `@radix-ui/*`, `clsx`, `tailwind-merge` |

`handle(Request): Response` is what makes the rest possible: `NextRequest` is a
`Request`, `NextResponse` is a `Response`, and Node 18+ has both as globals. Adapters for
Vite, Express or Hono are a few dozen lines each.

A test (`kit/__tests__/boundaries.test.ts`) fails if `kit/core` or `kit/server` import
`@/`, `next` or `react`, if `kit/core` imports `node:*`, or if `kit/ui` imports the app,
Next, Node or anything outside the list above.

---

## Wave 1 — the motor and the Next plug (server only)

**Goal.** Move the Review Bridge server into `@auis/server` with no Next dependency,
and make the Auis app serve it through `@auis/next` from one catch-all route. Behavior
identical; nothing visible changes.

**Scope.**
1. `kit/core`: move `components/auis-review/types.ts` and, from `lib/auis-review/`,
   `agentIdentity`, `agentRuntime`, `agents`, `commandParse`, `skills`,
   `reviewerHandle`, plus the `ReviewerRef` type (today in the `"use client"`
   `reviewers.ts`). The agent chip tone becomes a union declared in core (the UI's
   `AuMentionChip` accepts it structurally). Callers in the app import `@auis/core`.
2. `kit/server`: move `lib/bridge-store` and every `app/api/review-bridge/_*.ts`
   helper, `lib/auis-review/agentToken.ts`, and the 16 route handlers. Handlers take a
   standard `Request` (`new URL(request.url)` instead of `nextUrl`, `Response.json`
   instead of `NextResponse.json`). A small router maps method + path to handler,
   decodes path segments, answers 404 for an unknown path and 405 for a known path with
   an unhandled method. Paths that were computed at module load (`process.cwd()`) become
   lazy, with options `dataDir`, `backupDir`, `mentionRunner`, `basePath`; the defaults
   are exactly today's (`review-bridge/data`, `~/.auis/review-bridge-backups` or
   `REVIEW_BRIDGE_BACKUP_DIR`, `scripts/mention-run.mjs`, `/api/review-bridge`).
3. `kit/next`: `createReviewRoute(options)`.
4. The app: delete the 16 route files (a static route would shadow the catch-all) and
   add `app/api/review-bridge/[...path]/route.ts`. `runtime` and `dynamic` stay literal
   in that file. `flow-suggestions` and `page-edits` import the doc store and
   `getBridgeSession` from `@auis/server`.
5. Tests: parity tests for all 16 endpoints written **before** the move and run against
   the old routes, then kept green; the existing store/merge/reveal/backup tests move
   with their code; `npm test` globs include `kit/`.

**Not in wave 1.** The browser half of `@auis/next` (needs `@auis/ui`), any UI change,
the edit and flow bridges, publishing.

**Done when.**
- `npm test` passes with at least the 75 tests from before plus the parity tests, and
  the boundaries test.
- `npm run typecheck`, `npm run lint` (no new warnings), `npm run ds:check` clean.
- Through the running dev server: `curl /api/review-bridge/health` returns the same
  JSON; `curl /api/review-bridge/comments` lists the comments; the drawer loads in the
  browser; `npm run mention:dry -- <id> claude` reaches the bridge.
- Scaffold proof: with the branch pushed,
  `npx -y @auis/cli@0.2.2 <scratch-dir> --ref <branch> --no-git` produces a project
  where `kit/` exists and `npm run typecheck` passes.
- No reference to `app/api/review-bridge/_*` left in code, skills, docs or UI copy.

**Verify.** `npm test` · `npm run typecheck` · `npm run lint` · `npm run ds:check` ·
the curl, browser, mention-dry and scaffold checks above.

**Shipped (2026-10-10).** Where things ended up, for whoever continues:

| What | Where |
|---|---|
| Shared domain | `kit/core/src/` — `types`, `agentIdentity`, `agentRuntime`, `agents`, `commandParse`, `skills`, `reviewerHandle`; imported as `@auis/core/<module>` |
| Server entry | `kit/server/src/review/handler.ts` — `createReviewHandler(options)` and the route table |
| Options | `kit/server/src/review/config.ts` — `ReviewServerOptions`, `reviewPaths()` (read at the moment of use) |
| Handlers | `kit/server/src/review/routes/*.ts` — one file per old route, standard `Request`/`Response` |
| Helpers | `kit/server/src/review/{store,session,mention,backup,images,errors,project,merge,reveal,agentToken}.ts` |
| Doc store | `kit/server/src/docstore/` (also used by `app/api/flow-suggestions`) |
| Next adapter | `kit/next/src/index.ts` — `createReviewRoute(options)` |
| The app's route | `app/api/review-bridge/[...path]/route.ts` |
| Tests | `kit/server/src/review/__tests__/routes.test.ts` (parity, written against the old routes first), `kit/__tests__/boundaries.test.ts` |

Verified: 95 tests; the same health JSON, comments and archive through the dev
server; 404/405 from the router; the drawer loading in the browser with every call
answered by the catch-all; `npm run mention:dry` reaching the bridge; and a project
scaffolded by the published `@auis/cli@0.2.2` from the branch contains `kit/`,
typechecks and passes the 95 tests.

Known gaps carried forward: the auth seam is still "edit `kit/server/src/review/session.ts`"
(a `resolveSession` option comes with wave 3/4); the edit and flow bridges still live
in `app/api/`.
- `configureReviewServer()` keeps the options at module level. Next may bundle the
  catch-all and other routes (`app/api/flow-suggestions`) with separate instances of
  `@auis/server`, so options given to `createReviewRoute()` would not reach
  `getBridgeSession` or the doc store imported elsewhere. Harmless today (everything
  runs on the defaults). Wave 3 passes `dataDir: ".auis/data"` and later
  `resolveSession`: pass the config explicitly there instead of relying on the
  singleton.

---

## Wave 0 — anchor survival (gate before wave 2)

**Goal.** Know whether pins stay attached in apps Auis did not author before spending
wave 2 on portability.

**How.** A bookmarklet that lifts `cssPath()` and `resolveElement()` from
`lib/auis-review/elementAnchor.ts` verbatim. On each app: drop 5 pins, then resize,
navigate away and back, reload, and change data. Record survivals in a sheet. Start with
the validation host (Destiny Matrix: Next 16 App Router, React 19, Tailwind v4, no
shadcn/Radix/zustand), then a Vite SPA and one non-React app.

**Gate.** If survival is poor, fix anchoring first. Wave 2 does not start until the
sheet exists.

**Result (2026-10-10).** The sheet is [`docs/anchor-survival.md`](anchor-survival.md),
produced by `scripts/anchor-survival.mjs`. 125 of 130 pins survived. Every failure was a
data change in a list whose rows repeat the same label (a row inserted or removed moves
the pin to the neighbour), which is not specific to any host. Layout, routers, reloads,
SVG and a Vue app came through intact. The gate passes. The list fix (row context in the
fingerprint) is tracked in the sheet as its own follow-up, outside wave 2.

---

## Wave 2 — the chrome dresses itself (`@auis/ui`)

**Goal.** The review UI renders correctly in an app that has none of Auis's tokens,
Tailwind setup or components, and stops leaking styles into it.

**Facts to plan with.** The review UI is 26 files and about 6,100 lines in
`components/auis-review`, with 257 `className` attributes. It uses 14 `Au*` components
(`Icon`, `AuButton`, `AuDropdownMenu`, `AuSpinner`, `AuPill`, `AuModal`,
`AuMentionMenu`, `AuMentionChip`, `popover`, `AuToast`, `AuSheet`, `AuInput`, `AuEmpty`,
`AuCheckbox`) and colors like `bg-(--bg-muted)` that come from the product's tokens. The
Auis menu (`components/auis/AuisMenu.tsx`) is the mode switch the UI hangs from.

**Two routes, decide at the start of the wave:**
- *Shortcut, try first:* compile the existing Tailwind classes of the review UI into one
  static CSS file whose tokens are declared under `[data-auis-ui]`, renamed `--auis-*`
  so they cannot collide with the host's. Keeps the component code, so far less risk.
  Has to be validated against a host that also uses Tailwind (same class names, different
  rules).
- *Full:* collapse the 14 `Au*` into ~7 small own primitives (button, pill, icon, input,
  overlay, menu, notice), icons as inline SVG (no font), Tailwind compiled with a prefix.
  More work, cleaner result.

**Also in wave 2.**
- The browser half of `@auis/next`: the 3 files that import `next/navigation` go
  through router hooks the adapter provides.
- Move the DOM-side pure logic into `@auis/core`: `elementAnchor`, `scrollOffset`,
  `elementContext`, `format`, the client `storage/` implementations.
- No portal to `document.body` and no bare element selectors, so wave 4 (Shadow DOM)
  stays cheap.
- Do not bump `SCHEMA_VERSION` (it is a literal type on `ReviewComment`; bumping it
  invalidates every stored comment).

**Done when.** The Auis app looks the same. A test page with `globals.css` removed still
renders a legible chrome. The validation host renders the chrome with its own styles
untouched.

**Shipped (2026-10-11).** The shortcut route, with one change: the chrome could not keep
importing the app's `Au*` (the boundary forbids `@/`), so it carries its own copies of
the fourteen primitives. Where things ended up:

| What | Where |
|---|---|
| The chrome | `kit/ui/src/review/` — the old `components/auis-review` and `lib/auis-review` |
| Its primitives | `kit/ui/src/primitives/` — `Button`, `Modal`, `Sheet`, `DropdownMenu`… copied from the `Au*`, no `Au` prefix (not the product's design system; `ds:check` does not scan `kit/`) |
| Entry for a host | `ReviewChrome` (`kit/ui/src/ReviewChrome.tsx`): the chrome, its toast stack and its fonts in one element. Auis mounts it through `components/auis/AuisReview.tsx`, which passes the Edit/State switch as data (`modes`) |
| Scope | `ChromeScope` (`kit/ui/src/ChromeScope.tsx`): the `[data-auis-ui]` root, and one scoped portal root at the end of `<body>` for every overlay. App pages that render a chrome piece on their own (the inbox, the flow canvas, the agents panel) wrap that piece in it |
| Styles | `kit/ui/src/styles/chrome.source.css` → `npm run ui:css` → `chrome.css`: Tailwind compiled from `kit/ui/src` only, every rule under `[data-auis-ui]`, no cascade layers (a host's unlayered CSS would beat them), `--tw-*` → `--auis-tw-*`, keyframes prefixed `auis-`, rem → px. `kit/ui/src/__tests__/chrome-css.test.ts` fails when it is stale or any of that breaks |
| Tokens | `--auis-*`, a copy of the neutral baseline, declared in `chrome.source.css` — the chrome's, not the product's, so they live outside `globals.css` and its token authority. `--au-*` and `--fg-primary`/`--fg-tertiary` keep their names inside the scope because stored comments reference them |
| Router | `kit/ui/src/router.tsx` (default: the window and a page load) and `@auis/next/client` (`NextReviewRouter`, mounted once in the root layout) |
| Moved to core | `elementAnchor`, `scrollOffset` (its pure half), `elementContext`, `format`, `fireClick`, `findClickable`, `iconLigature`, the three client storage implementations, the overlay attribute and storage keys (`constants`), and the agents' marks inline (`agentMarks`) |

Verified:
- **The Auis app looks the same.** Twenty-eight screenshots (light and dark) of every
  chrome surface were taken before the first change, against a mocked bridge and a fixed
  clock. After every step, all 28 were pixel-identical to them.
- **The chrome looks the same without `globals.css`.** With every app stylesheet replaced
  by `chrome.css` alone, the eighteen chrome surfaces were pixel-identical to the same
  surfaces with the app's CSS, in both themes. The page around them was unstyled.
- **The validation host is untouched.** A scratch copy of Destiny Matrix was given the
  kit, the route and the two layout lines. Its three pages were pixel-identical to the
  untouched app, and the computed styles of `body`, `header`, `h1`, `.label`, `button`,
  `a`, `input` and `svg` matched. They also matched with Review on, and with the drawer
  open (apart from Radix's scroll lock on `body` while the drawer is open). Inside the
  host, a pin dropped on the `h1` was saved through the host's own bridge, and the `@`
  menu showed the agents' marks.
- Behaviour, end to end (`scripts/chrome-check/behave.mjs`), 16 checks:
  - the toolbar's Edit and State switch
  - a comment from another screen opening through Next's router, with no page load
  - the chrome's own toast
  - the `@` menus in the drawer, the inbox and the flow canvas
  - the chrome pieces the inbox renders on its own
  - the Agents panel
  - a console with no errors or DOM-nesting warnings

  The same checks pass against `next start`, and the chrome surfaces match the dev
  server's pixel for pixel.
- `npm run mention:dry` still reaches the bridge, and the data is unchanged.
- 99 tests, typecheck, `next build`, `ds:check`; lint at the same 28 warnings as `main`.

**Verify (to resume or to check a later change).** With `npm run dev` running, and
Playwright available (`playwright-core`, or `PLAYWRIGHT_MODULE`):

```bash
node scripts/chrome-check/shoot.mjs before
```

Run that on the commit before the change, then this on the change:

```bash
node scripts/chrome-check/shoot.mjs after
```

Compare the two runs; it should report 28/28 identical:

```bash
node scripts/chrome-check/compare.mjs before after
```

Shoot with the app's CSS swapped for `chrome.css` alone:

```bash
BARE=1 node scripts/chrome-check/shoot.mjs bare
```

Compare only the chrome surfaces; it should report 18/18 identical:

```bash
CLIPS=1 node scripts/chrome-check/compare.mjs after bare
```

Run the behaviour checks; all should pass:

```bash
node scripts/chrome-check/behave.mjs
```

The bridge is mocked in these scripts, so they never write to the real data. Then run
`npm test`, `npm run typecheck`, `npm run lint`, `npm run ds:check` and `npm run build`.

Known gaps carried forward:
- **The backup pool was shared across projects.** Fixed right after wave 2, as wave 3's
  prerequisite. Backups lived in `~/.auis/review-bridge-backups` for every project on the
  machine. A project with no `comments.json` restored the newest snapshot in that pool,
  whichever project had written it, and the host copy came up with another app's
  comments. See wave 3.
- Icons still come from the Material Symbols font, which the chrome links from Google
  Fonts when the page lacks it, along with Geist. Wave 4's Shadow DOM needs them inline.
  `loadFonts={false}` turns the links off.
- Only a Next host was tried. The default router (window + page load) has no host behind
  it yet. Vite, Express and Hono are wave 4.
- The font check only looks for a Google Fonts `<link>`. A host that serves its own
  `@font-face` named "Geist" still gets Google's faces linked on top, and those can
  change the weights the host sees. Check `document.fonts` instead, or default
  `loadFonts` to off when `init` writes the layout lines.
- In app pages, a class the app passes into a chrome piece inside `ChromeScope` loses to
  the chrome's base styles when the chrome's own CSS does not have that class. Pass layout
  classes to a wrapper outside the scope.

---

## Wave 3 — install into someone else's repo

**Goal.** `npx @auis/cli init --only review` in a Next App Router host.

**Scope.**
- **Prerequisite, done: per-project backups.** The default backup folder is
  `~/.auis/review-bridge-backups/<projectBackupKey()>`, the first 16 hex characters of
  the sha256 of the project's working directory. Koru's bridge uses the same key.
  - `ensureRestored()` only sees that project's own snapshots.
  - Snapshots from before the change sit at the folder's top level and are never
    restored from.
  - A project's first read backs it up if it has no snapshot yet.
  - Tests: `kit/server/src/review/__tests__/backup-*.test.ts`.

  The key follows the working directory, not the data folder. So when `init` moves a
  host to `.auis/data/`, the missing `.auis/data/comments.json` is restored from that
  project's own snapshots. That is a migration for free, and `init` should rely on it.
- CLI: `init` stops being an alias of create (today `create`, `init` and `new` all
  scaffold — `CREATE_ALIASES` in `packages/auis/src/cli.mjs`). `create`/`new` keep
  scaffolding; `init` installs into the current repo. `init --dry-run` is `doctor` plus
  the write plan, one code path.
- What `init` writes in the host: `app/api/review-bridge/[...path]/route.ts` (see
  Decisions for why not `app/api/auis`),
  two lines in the root layout, one dependency in `package.json`, a delimited block in
  `.gitignore`, `.auis/manifest.json` (every artifact it created or edited, with
  hashes) and `.auis/data/` (replaces `review-bridge/data/`). It never overwrites
  `AGENTS.md`, `.mcp.json`, `globals.css`, `tsconfig.json` or `components.json`.
- `auis uninstall` reads the manifest and restores the repo: `git status` clean.
- Publishing: each package gets its `package.json`, a build to JS + `.d.ts`, and an
  `npm publish` the owner confirms (2FA). The CLI is republished.
- The mention runner (then `scripts/mention-run.mjs`) ships with `@auis/server` as a bin, so
  hosts get the `@Claude` trigger.

**Done when.** On the validation host: `init` → `git status` shows exactly the touch
points → pins work → `uninstall` → `git status` clean. `doctor` verdicts match what
the host actually does.

---

**Shipped (2026-10-11).** Where things ended up:

| What | Where |
|---|---|
| `init` / `uninstall` | `packages/auis/src/install.mjs`. `planInstall()` is the one plan: `doctor` prints it and `init` carries it out |
| Manifest | `.auis/manifest.json` in the host: every artifact, with the sha256 of the file before and after `init` and the inserted lines; the original bytes of every edited file under `.auis/originals/` (gitignored) |
| The layout lines | `import { AuisReview } from "@auis/next/client"` and `<AuisReview />` before `</body>`, in the file's quote and semicolon style. `AuisReview` (`kit/next/src/client.tsx`) holds its own Suspense boundary, the Next router and `ReviewChrome` |
| The route | `createReviewRoute({ dataDir: ".auis/data" })` — the explicit option, not the singleton, as wave 1 asked |
| Packages | `kit/*/package.json` (0.1.0, ESM, `exports` `.` and `./*` into `dist/`); `kit/scripts/build.mjs` (tsc file by file, `.js` added to relative imports, `chrome.css` copied, `"use client"` kept); `npm run kit:smoke` loads the build from `node_modules` the way an app would (CI runs it) |
| Mention runner | `kit/server/bin/` (`mention-run.mjs`, `mention-cli.mjs`, a generic `mention-prompt.md`), the `auis-mention-run` bin. The route resolves the installed bin from the project's `package.json`; it passes its own origin as `AUIS_BRIDGE_URL`, which the runner accepts only on loopback, so a host on another port works. A project's `.auis/mention-prompt.md` (or Auis's `scripts/mention-prompt.md`) replaces the prompt |
| CLI | 0.3.0: `init` is a command, no longer an alias of create; `doctor` only promises a shared queue where `init` can mount one (Next App Router) |

How `uninstall` decides, per file: if it still has the bytes `init` left, the original
bytes come back; if the user changed it, only what `init` inserted comes out (the import
and element lines, the dependency, the `.gitignore` block) and the package manager
re-syncs the lockfile; a route the user edited is kept with a warning (`--force`
removes it), and the manifest stays while anything of `init`'s is left. The comments in
`.auis/data` are moved to `~/.auis/review-bridge-backups/<project key>/uninstalled-<time>/`
(the bridge's own per-project folder), not deleted, unless `--purge`.

Verified on a clone of the validation host (Destiny Matrix), installing the four
packages from a local Verdaccio registry built from this branch:
- `init --dry-run` printed seven places and wrote nothing; `init` then touched exactly
  those: `git status` showed `.gitignore`, `app/layout.tsx`, `package-lock.json` and
  `package.json` modified, `.auis/` and `app/api/review-bridge/` new, nothing else.
- `next build` passed with every page still prerendered static. The only build warning
  is the host's own (`app/api/consult`).
- In `next dev`: `/api/review-bridge/health` answered; Review opened from the pill; a pin
  dropped on the hero was saved to `.auis/data/comments.json` (no `review-bridge/`
  folder); its `@Claude` fired the trigger, which spawned the runner from
  `node_modules/@auis/server/bin`, reached the bridge on the host's port (3100), and
  built a dry run with the generic prompt.
- `uninstall` restored every file and `git status` came back clean, including ignored
  files other than `node_modules` and `.next`. The comment was in the project's backup
  folder, next to the bridge's own snapshots.
- `doctor` on the same clone: the five `review.*` rows say supported, which is what the
  host did; the plan it prints is the seven places `init` touched.
- Scaffold proof: the published `@auis/cli@0.2.2` scaffolding from this branch gives a
  project with `kit/` (and `kit/server/bin`), which typechecks and passes the 105 tests.
- After publishing, the same round trip against the real npm registry on a fresh clone,
  with `npx @auis/cli@0.3.0`: `init` (the lockfile resolves `@auis/*` from
  registry.npmjs.org) → the same seven places → `next build` → a pin and its `@Claude`
  dry run → `uninstall` → `git status` clean. `npm audit` on the installed host lists
  the same 17 advisories as the untouched host, none in `@auis/*`.
- Unit tests (`packages/auis/test/install.test.mjs`) cover the same round trip on a
  fixture, a second `init` changing nothing, surgical removal after the user edits the
  touched files, a route the user changed, a host with no `.gitignore`, and refusing
  to overwrite an existing bridge route.

Known gaps carried forward:
- The `@auis/server@0.1.0` tarball carries `bin/__tests__/mention-cli.test.mjs` (10 kB,
  harmless). `files` now leaves it out; it goes with the next kit release.
- The Agents panel lives in Auis's dot, which a host does not have. A host changes an
  agent's ceiling or switches it off through `PUT /api/review-bridge/agent-settings`.
  Claude starts on, with the `edit` ceiling (the trigger itself stays opt-in:
  `AUIS_MENTION_TRIGGER=1`).
- `uninstall` leaves the packages in `node_modules` until the next install, by design:
  running one would rewrite the lockfile it just restored.
- Only the Next App Router. `--only` accepts `review` alone; Edit, State Mode and the
  flow driver are not installable into a host. `doctor` lists which rows `init` brings
  (`installable.capabilities`).
- The peers say React 18+ and Next 14+. Only React 19 / Next 16 was run; 18 is inferred
  from the code (no React 19-only API in `kit/ui` or `kit/next`, refs through
  `forwardRef`).
- Only npm was run end to end. Under pnpm `@auis/server` is not hoisted; the route finds
  the runner through `@auis/next` instead (checked with a pnpm install from the local
  registry, not with a running host).
- `auis init` adds `.auis/manifest.json` as an untracked file. Committing it lets a
  teammate run `uninstall` too (without `.auis/originals/`, which is local, every file
  takes the surgical path).

## What installs next (design, 2026-11-04)

`auis init` now shows a menu (`packages/auis/src/modules.mjs`). Review is the only row
that can be picked; State Mode, Edit Mode, Styleguide and UX Flows are listed with
the reason they cannot be. This section compares the candidates for the second row.

The constraint they are judged against comes from the owner's direction for Auis:
a module documents or acts on the **host's own** components and screens, never
ships Auis's `Au*` components or tokens into the host, and installs through
touch points `uninstall` can reverse, the same way Review does.

| Candidate | What the host gets | What it takes | Size | Fit |
|---|---|---|---|---|
| **State Mode + flow driver** (`states`) | Switch a screen's states in place, and `?ge=` deep links that replay clicks to reach a modal, a menu or a wizard step. `doctor` rates the driver `supported` in any React 18+ host; State Mode is `degraded` because it needs a registry. | Move `FlowStateDriver`, `lib/auis/geRecipe.ts` (already pure and tested), the states store and types into `@auis/ui`. Rebuild `StatesToolbar` on the chrome's primitives, as wave 2 did for Review. Export `useScreenStateOverride` for the host's pages. `init` writes a host-owned `auis.states.ts` stub and passes it to the mount in the layout it already edits. No new server route; the matrix page stays Auis-only at first. | one wave | Strong: it acts on the host's screens through the DOM and the URL, with no host markup required. |
| **Styleguide of the host's components** (`styleguide`) | A page listing the host's own components: props, variants, the tokens they use and where they are used. Live rendering comes later. | A scanner that reads the host's source; the deferred host "component canvas" `source.ts` (props, variants, tokens, consumers) is the seed, but it reads a hand-written nav, not an arbitrary repo. Plus a route the host mounts (`app/auis/styleguide/[...]`), and a decision on what "document" means before anything renders, because isolated rendering needs props and fixtures the scanner cannot invent. | two waves, research first | The most asked-for (it is what someone means by "install the styleguide") and the owner's stated direction, but the least defined. |
| **Edit Mode** (`edit`) | Text edits and reordering in any host; style edits only with the host's tokens; variant, typography and icon swaps are `unsupported` until the host supplies a map. | The page-edits server into `@auis/server`, the inspector rebuilt on chrome primitives, and a host token and variant map. Materializing edits into code holds only for the App Router. | two waves | Partial: half its controls are keyed to Auis's own class names. |
| **UX Flows** (`flows`) | Flow diagrams that are pages in the host. | Adds `@xyflow/react` to the host, plus the authoring skills. | one to two waves | Lowest demand; adds a heavy dependency. |

**Recommendation: `states` next, then `styleguide` as its own designed wave.**
`states` is the smallest new surface: no server route, the init touch points it
needs already exist, its core was extracted and tested in the port, and it brings a
second working row to the menu soon. `styleguide` is the one people ask for and the
one that matters most to the direction, so it deserves a written design first,
starting with an inventory-only first slice (no rendering), not a rushed build. Edit
Mode waits for both.

Each new module adds one entry to `MODULES`, its touch points to `planInstall` and the
manifest, its verdict rows to `doctor`, and a Destiny Matrix round trip
(init → build → use → uninstall) before release, the same gate wave 3 used.

## Wave 4 and later

- Move the chrome into an open Shadow DOM root (needs wave 2's inline icons: `@font-face`
  does not work inside a shadow root; CSS variables do inherit through it, so the
  `--auis-*` rename stays required).
- `@auis/vite` / `@auis/express` / `@auis/hono` adapters around the same `handle()`, and
  a framework-agnostic mount for the chrome (Vue and similar are in scope; plain HTML is
  not the focus).
- Bring the edit bridge (`page-editor`) and the flow suggestions into `@auis/server`.
- Auth for hosts with a login: `createReviewHandler({ resolveSession })` is the seam;
  the origin's permission-table work (roles, invites, profiles) only matters once a host
  uses it.

## Invariants for every wave

- `/api/review-bridge/*` keeps answering the same JSON; the solve skills and the
  mention runner must keep working unchanged.
- `npx @auis/cli` (the published version) must still produce a working project from
  `main` after the merge. Run the scaffold proof whenever folders move.
- `kit/core` and `kit/server` never import `@/`, `next` or `react` (enforced by test).
- Data on disk stays readable: same files, same schema version, same backups folder.
