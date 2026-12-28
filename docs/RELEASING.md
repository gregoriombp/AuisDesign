# Releasing the installer and the kit

`npx @auis/cli@latest my-product` and `npx @auis/cli@latest init` are served by
six npm packages that live in this repository:

| Package | Directory | Status | Why it exists |
|---|---|---|---|
| [`@auis/cli`](https://www.npmjs.com/package/@auis/cli) | `packages/auis` | published | The CLI. `npx @auis/cli@latest` resolves this name; the binary it installs is still called `auis`. |
| `create-auis` | `packages/create-auis` | not published | Alias so `npm create auis@latest` works. Depends on `@auis/cli`. |
| [`@auis/core`](https://www.npmjs.com/package/@auis/core) | `kit/core` | published (0.2.2) | The Review Bridge's shared domain. |
| [`@auis/server`](https://www.npmjs.com/package/@auis/server) | `kit/server` | published (0.2.2) | The Review Bridge server, and the `auis-mention-run` bin. |
| [`@auis/ui`](https://www.npmjs.com/package/@auis/ui) | `kit/ui` | published (0.2.2) | The review chrome. |
| [`@auis/next`](https://www.npmjs.com/package/@auis/next) | `kit/next` | published (0.2.2) | The Next.js adapter — the one dependency `auis init` adds to an app. |

The unscoped name `auis` is **not** ours and never was: npm rejects names it
considers too similar to an existing package, and only says so at publish
time, so the CLI shipped under the `@auis` scope instead (scoped names skip
that check). `npx auis@latest` 404s — never document it.

The Next.js app at the repository root is **never** published (`"private": true`).
The CLI does not bundle the template — it downloads this repository as a tarball
at run time — so **a change to the app ships the moment it lands on `main`**. Only
changes under `packages/` need a release.

## Versioning

The CLI version is its own thing; it does not track the template. Bump
`packages/auis/package.json`:

- **patch** — fixes inside the CLI;
- **minor** — new flags, subcommands or scaffold behaviour (e.g. `doctor`, a change to `PRUNE`);
- **major** — a flag or default that breaks existing invocations.

`create-auis` pins `@auis/cli` with a caret range. On `0.x` a caret only floats
within the minor (`^0.2.0` means `0.2.x`), so until `1.0.0` re-release
`create-auis` whenever `@auis/cli` bumps its minor, and whenever its own `bin`
changes.

## The kit (`@auis/core`, `server`, `ui`, `next`)

The four kit packages share one version, bumped together in every
`kit/*/package.json` (and in the `^x.y.z` ranges they declare on each other).
`KIT_VERSION` in `packages/auis/src/install.mjs` is the range `init` writes; a
test fails when it differs from `kit/next/package.json`. So a kit release that
`init` should install is also a CLI release.

Each package's `prepack` builds its `dist/` (`kit/scripts/build.mjs`: tsc, file
by file, then `.js` added to relative imports and `chrome.css` copied), so
`npm publish` from the folder is all it takes. Order matters, because each one
depends on the ones before it, and `init` writes a version that has to exist:
core, server, ui, next, and only then the CLI. The **Publish packages**
workflow keeps that order (see "Publishing" below).

Check a tarball before the first real publish with `npm pack --dry-run` in the
folder.

To try a release end to end without publishing, publish to a local registry
(Verdaccio) with a throwaway `--userconfig`, then run `init` in a scratch copy
of a host with `npm_config_userconfig` pointing at it. That is how wave 3 was
validated (`docs/review-bridge-packages-plan.md`).

## Publishing

Publishing runs in GitHub Actions, with no npm token anywhere. Each of the five
packages (`@auis/cli` and the four of the kit) names this repository and the
workflow file `publish-cli.yml` as its trusted publisher on npmjs.com (package →
Settings → Trusted Publisher, with `npm publish` allowed). npm then accepts a
publish from that workflow, and the tarball carries provenance. The file name is
part of that trust: renaming the workflow breaks publishing until the five
settings are redone.

1. Bump the versions, commit, merge to `main`.
2. Actions → **Publish packages** → `package: kit`, `dry-run: true`. Read the
   packed file lists, then run it again with `dry-run: false`. It publishes
   core, server, ui and next in that order and skips a version that is already
   on npm, so a run that stopped halfway can be run again.
3. The same for `package: auis` (the directory; it publishes `@auis/cli`), once
   the kit version `init` writes is live. A new version takes two or three
   minutes to show in `npm view`.
4. For the alias, `package: create-auis` — always **after** the `@auis/cli`
   version it depends on is live. It has never been published, and a trusted
   publisher is set in the settings of a package that exists, so its first
   publish comes from a machine. The unscoped `create-auis` name is still
   unclaimed; if npm refuses it, publish it as `@auis/create` instead, which
   makes the command `npm create @auis my-product`, and update the docs
   accordingly.

Publishing from a machine still works: `npm login`, then `npm publish --access
public` in each folder, in a real terminal, because npm asks for the owner's
2FA on every one. That is how every version up to kit 0.2.1 and CLI 0.5.4 went
out. It leaves no provenance.

Then verify from a clean directory:

```bash
npx @auis/cli@latest probe --no-install --no-git && rm -rf probe
npx @auis/cli@latest doctor . --json > /dev/null        # reads, writes nothing
npm create auis@latest probe -- --no-install --no-git && rm -rf probe   # once create-auis is published
```

Before a release, locally:

```bash
npm run test:cli                                          # unit tests
node packages/auis/bin/auis.mjs /tmp/probe --no-install    # end-to-end, ~1s
node packages/auis/bin/auis.mjs doctor /tmp/probe          # doctor on the result
```

## What ships

`files` in each `package.json` limits the tarball to `bin/`, `src/` and the
README. Check it before a real publish:

```bash
cd packages/auis && npm pack --dry-run
```

The CLI has **zero runtime dependencies**, so `npx` starts in about a second.
Keep it that way.

## History

- `@auis/cli@0.1.0` (2026-09-15) — scaffold only. It predates `doctor`: on that
  version `npx @auis/cli doctor` scaffolds into a directory named `doctor`.
- `0.2.0` — first version with `doctor`. Publish it before pointing anyone at
  the `doctor` docs.
- `0.2.1` — `doctor` no longer tells a server-less host to run `npx @auis/server`,
  a package that was never published.
- `0.2.2` — `doctor` marks every capability that lives in the builder chrome
  (Review, Edit, flow driver, State Mode) unsupported when the host has no
  React 18+, and names the host's UI library (Vue, Svelte…) as the reason.
- `0.3.0` — `init` installs Review into an existing Next.js App Router app
  (`@auis/next@^0.1.0`) and `uninstall` reverses it. **Breaking:** `init` is no
  longer a name for create — `npx @auis/cli init my-app` now refuses a folder
  with no `package.json` and points to `npx @auis/cli my-app`. `doctor` prints
  the plan `init` carries out, and only promises a shared comment queue where
  `init` can mount one. `create-auis` needed a re-release with `^0.3.0`; it was
  never published, and its range is `^0.5.0` now.
- `0.4.0` — `init` asks what to install: a checkbox menu of every module (Review
  installs today; State Mode, Edit Mode, Styleguide and UX Flows are listed with
  the reason they cannot be picked yet). `--only a,b` skips the menu and refuses,
  with the reason, a module that cannot install; `--yes` takes every module that
  installs. `doctor` prints the same list. `init` writes `@auis/next@^0.2.0`,
  together with the kit 0.2.0 (the pill composer, the agent-working state,
  raster-only attachments).
- `0.4.1` — `uninstall` cleans the lockfile when `init` could not install (the
  install failed, or `--no-install`) and the person ran it afterwards: the kit's
  entries used to stay in the lockfile. Kit 0.2.0 and CLI 0.4.0 went to npm on
  2026-11-06; a round trip on a fresh Destiny Matrix clone against the real
  registry passed (`init` → `next build` → bridge live → `uninstall`), with
  `npm audit` listing the same 22 advisories as the untouched host, none in
  `@auis/*`.
- `0.4.2` — `doctor` and `init` no longer read the worktree copies Claude Code
  keeps under `.claude/worktrees/`: they counted every file twice and reported a
  stale copy's code as the app's (an `attachShadow` in a worktree flagged the
  host as using web components). `init` run outside an app now says what is
  wrong with the folder (no `package.json`, or one that declares no framework)
  and to run it from the app's root, instead of "this is no JavaScript
  framework". `--only` no longer ends a refusal with two periods.
- `0.5.0` — on npm since 2026-11-13. The scaffold prunes `.github/readme` (the images of
  the Auis README) and `.gitattributes` (which only export-ignores them). The
  tarball already leaves both out, so this only changes the `git clone`
  fallback, which does not read `export-ignore`. The kit stays at 0.2.0: the
  `turbopackIgnore` marks added to `kit/server` on 2026-11-12 fix this
  repository's own build, where the kit is consumed as source. An app that
  installed 0.2.0 from npm was checked on Next 16.2.10 and 16.4.6 before
  deciding: no tracing warning, and no project file in the bridge route's
  trace. A kit release for it would change nothing in an installed app.
  Checked from a clean directory against the registry after the publish:
  `npx @auis/cli@latest` scaffolds without `.gitattributes` or
  `.github/readme`, and `doctor` on the result writes nothing.
- `0.5.1` — the package README counts 38 agent skills (it said 32). No code
  change: the six new skills (`auis-distill`, `auis-bolder`, `auis-animate`,
  `auis-affordance-audit`, `auis-foundation-health`, `prose-sweep`) reached
  `npx @auis/cli@latest` the moment they landed on `main`, because the CLI
  downloads the template at run time.
- `0.5.2` — the scaffold renames the root of `package-lock.json` along with
  `package.json` (top-level and `packages[""]` `name`/`version`). It used to
  rename only `package.json`, so the first `npm install` rewrote those four
  fields and every new project started with a modified lockfile right after the
  CLI's own first commit. A lockfile that is missing or does not parse is left
  as it is.
- `0.5.3` — the package README counts 39 agent skills (it said 38), and the
  `git clone` fallback prunes `figma/` (the Figma agent skills, which are
  uploaded to Figma and never run in a project; the tarball already leaves
  them out through `export-ignore`). `auis-deslop`, the State Mode cursor and
  shortcuts, and the `states:list` / `states:smoke` scripts reached
  `npx @auis/cli@latest` the moment they landed on `main`. The kit stays at 0.2.0: the only kit change
  (`DESTRUCTIVE` exported from `kit/ui/src/review/revealTrail.ts`) is read by
  this repository's scripts from source, and an installed app never imports
  it.
- `0.5.4` — `init` writes `@auis/next@^0.2.1`, together with the kit 0.2.1. In
  the kit, the Review pill becomes the floating Auis item: collapsed it is the
  Auis symbol on a translucent surface, a click or ⌘⇧Y opens the Review bar in
  place, and a handle on the bar's left edge moves it (drag or arrow keys; the
  position is kept in the browser). `ReviewChrome` takes `menu` and
  `hideAtRest`, both optional: an app that got Review from `init` passes
  neither and sees the item and the bar, with no menu. The kit changes that
  stayed out of npm since 0.2.0 ship with it (the `turbopackIgnore` marks in
  `kit/server`, the embedded-host options in `kit/ui`, `DESTRUCTIVE` exported
  from `revealTrail.ts`). In the CLI, the line `init` prints at the end and
  the package README say "the Auis symbol" where they said "the pill". The
  template side of the same change (the hub, the Review Bridge inbox, the
  setup page and the item with the Auis menu in its bars) reached
  `npx @auis/cli@latest` the moment it landed on `main`. Rule from this
  release on: a change to the review chrome is not done until the kit on npm
  carries it too, in the same piece of work.
- `0.5.5` — the first release published by the workflow, through trusted
  publishing and with provenance (see "Publishing"). `init` writes
  `@auis/next@^0.2.2`, together with the kit 0.2.2. Same code as 0.5.4 and kit
  0.2.1: npm validates a trusted publisher on its first publish, and a version
  that is on npm cannot be published again. The workflow had never completed a
  real publish before (the repository had no `NPM_TOKEN` secret, and npm retires
  direct publishing with tokens that skip 2FA in January 2027); it now needs no
  token, runs on Node 24 with npm 11.5.1 or later, and publishes the kit too.
