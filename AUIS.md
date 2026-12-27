# Auis

Auis is the visual builder layer of this repository. It
brings the design system, product screens, UX flows, screen states, visual
review, and agent workflows into one code-native environment for building
product UI. It is product-agnostic: it ships with neutral foundations and
product-neutral examples, and everything product-specific is created on top of
it by the skills.

Its purpose is to shorten the distance between product intent and implementation:
the real design system lives in code, screens are navigable, flows are editable,
every screen state is one URL away, and visual comments become a local work queue
that agents can resolve with user approval.

## Current Surfaces

| Surface | Route | Role |
|---|---|---|
| Welcome | `/auis/welcome` | First-run setup form: project name, a one-line "what is your product", and a logo upload. Posts to `/api/setup`, which seeds the brand overlay the builder chrome reads. Also surfaced as a soft-gate card on the hub (`/auis`) until setup is done. |
| Styleguide | `/auis/styleguide` | Live design system source: foundations, tokens, `Au*` components, brand, patterns, the Review Mode foundation page, the review inbox and the link to the State Mode matrix. |
| Projects | `/auis/projects` | Workbench for imported projects/screens, design-system update requests, and build requests. The hub card, the Auis menu and the page itself call it "Import from Figma". |
| Product entry | `/auis/product` | Where the hub's product card lands while the product has no page: how to create the first one. Once a page exists it forwards to the first linkable route outside `app/auis` and `app/api` (the shipped root redirect does not count) and the hub links there directly. |
| UX Flow hub | `/auis/ux-flow` | Gallery + sidebar of every UX flow. Each flow is its own page (`/auis/ux-flow/<slug>`) with the flow editor: screen previews, comments, structural suggestions, inline sub-flow expansion, and a changelog. Compiled ("golden-eye") views overlay several journeys in one graph. |
| State Mode matrix | `/auis/states` | Every registered screen rendered in every registered state, side by side (iframes with `?chrome=0`). Each cell is a real deep link; `npm run states:pdf` exports the matrix. |
| Review Inbox | `/auis/styleguide/review` | Inbox for comments created through Review Mode: filters, permalinks, approve / reject / reopen. |
| Review Bridge (dashboard) | `/auis/review-bridge` | In-app inbox of the Review Mode comments. UX-flow suggestions and the team (identities + roles) are no longer tabs; each still opens at `?view=suggestions` and `?view=team`. |
| Review Bridge (data) | `review-bridge/data/` | Runtime files written by the same-origin `/api/review-bridge/*` routes (gitignored). Not a server: there is nothing to start besides `npm run dev`. |
| Flow Bridge (data) | `flow-bridge/data/` | Runtime files written by `/api/flow-suggestions` (gitignored). |
| Design System Tweaks | `/auis/design-system-tweaks` | Controlled foundation/token experiments and visual impact checks. No longer listed on the hub or in the Auis menu; the route still opens by URL. |
| Roadmap | `/auis/roadmap` | Non-authoritative parking lot for ideas about the Auis builder itself. No longer listed on the hub or in the Auis menu; the route still opens by URL. |

## Mental Model

Auis is not separate documentation for the product. It is a product layer
that runs with the Next.js app. That is the shape of the template a new Auis
project starts from; the direction is a toolkit that installs into an existing
product — React first, then other frameworks through a self-contained mount —
without changing what is already there. The first piece of that ships:
`npx @auis/cli init` shows a menu of the modules Auis can install into an
existing Next.js App Router app — Review installs today; State Mode, Edit Mode,
the styleguide and UX Flows are listed with the reason they cannot be picked yet
— and `uninstall` reverses it. `npx @auis/cli doctor` reports what would work in
a given repository, the same module list included. The self-contained mount for other frameworks does not ship
yet.

- **Design system as source of truth:** official components live in
  `components/ui/Au*`, use tokens from `app/globals.css`, and are documented in
  the styleguide.
- **Builder by composition:** new screens should start from existing `Au*`
  components. When a missing piece is reusable, it becomes an official design
  system component.
- **Flows as code:** UX flows are React pages with structured nodes and edges,
  not static images.
- **States as URLs:** a screen state is a query param, never hidden component
  state. The State Mode registry maps those params, so the matrix, the toolbar
  and the flow deep links all replay the same URL.
- **Review as work queue:** visual comments carry route, location trail and
  target context, so local agents can resolve them before the user approves or
  rejects the result.
- **Three global modes:** the root layout mounts Review Mode (⌘⇧Y), Edit Mode
  (⌘⇧E) and State Mode (⌘⇧S) providers, the floating Auis item (AuisReview, with the Auis menu in its bars) and the
  `FlowStateDriver` so the tools work on product routes too. The modes are
  mutually exclusive.
- **Skills as execution contracts:** agents use Auis skills to follow repo
  rules instead of inventing file structure.

## Creating New Work

### First-Run Setup (a fresh Auis project)

A project starts with `npx @auis/cli@latest my-product` (or a clone of the repository).

Use `auis-setup` — or open `/auis/welcome` and fill the form (project name, a
one-line "what is your product", a logo upload). `auis-setup` is a guided
orchestrator: it sequences the three creators — `auis-brand` (name, mark, one-line
identity), then `auis-foundation` (tokens), then `auis-voice` (voice + locale) —
checking in between each, then flips setup to done so the hub's welcome card
disappears. The form's `/api/setup` route writes the logo to
`public/assets/brand/` and the brand overlay to
`app/auis/_data/brand.runtime.json` (gitignored); `auis-brand` materializes that
intent into `PRODUCT_CONTEXT.md` and the app chrome (`components/ui/AuLogo.tsx`).

### New Design System Component

Use `auis-new-component`.

Expected output:

- `components/ui/Au[Name].tsx`
- showcase at `app/auis/styleguide/components/au-[name]/page.tsx`
- entry in `app/auis/styleguide/navigation.ts`
- existing tokens only
- shadcn primitive installed and wrapped when appropriate

### New Screen or Screen Redesign

Use `auis-new-page`.

The agent should first compose the screen with existing `Au*` components and
feature modules. If the screen exposes a reusable pattern that the design system
does not have, create that pattern with `auis-new-component`. If it is
feature-specific, keep it local in `_components` or in the feature module.
When the screen has more than one state, register them with `auis-update-states`
(see "State Mode" below).

### New UX Flow

For a new flow, prefer the standalone
[`auis-ux-flow`](https://github.com/gregoriombp/auis-ux-flow) skill: several
journeys on one board, written as data files (`ux-flows/<slug>.flow.js`) with a
single-file viewer, in any repository.

The hub skills are legacy and still work for flow pages that live here: use
`auis-create-ux-flow` (single journey) or `auis-create-ux-flow-golden-eye`
(compiled view of several journeys), depending on the flow source. Structural
updates to those pages go through `auis-update-ux-flow`.

The editable file lives at:

```txt
app/auis/ux-flow/[slug]/page.tsx        # exports NODES / EDGES + the page
app/auis/ux-flow/_data/flow-meta.ts     # { slug, title, description, group } — feeds the hub and its sidebar
```

Product-neutral references: `app/auis/ux-flow/example/page.tsx` and
`app/auis/ux-flow/example-golden-eye/page.tsx`.

### Review Comments

`npm run dev` serves the Review Bridge through same-origin routes
(`/api/review-bridge/*`, one catch-all handing every request to `@auis/server`
in `kit/server`) that persist to `review-bridge/data/`. There is no separate
server, no port and no token in local development.

- Every comment carries the route, a human-readable location trail, the target
  element anchor and the steps needed to reveal it.
- `auis-review-bridge-solve` batch-resolves the open queue from an agent
  session. Executors move work to `in_review`.
- **Mention trigger (local dev only).** With `AUIS_MENTION_TRIGGER=1` in
  `.env.local`, writing `@Claude …` or `@Grok …` in a comment or a reply opens
  that agent's own CLI right there, from the route that stored it
  (`kit/server/src/review/mention.ts`). Nothing polls and nothing waits: the
  write is the event. Five gates, all required — never in production, only the
  admin's own writes, never a write authored by an agent (or agents would drive
  each other), only on creation (re-saving an old comment does not fire), and
  only for an agent switched on in the Auis menu.
- The menu's **Agents** panel has one row per agent: an on/off switch and a
  ceiling — **Reply** (read and answer) or **Edit** (change code, send to review,
  answer) — plus the model where there is a choice. The comment's wording can
  ask for less than the ceiling, never more; CLI flags enforce it
  (`kit/server/bin/mention-cli.mjs`), not the prompt alone. Claude runs `claude -p`;
  Grok runs xAI's Grok Build (`grok -p`); Codex is registered but has no engine
  yet and stays off.
- `kit/server/bin/mention-run.mjs` runs the mentioned agents in order: Reply starts at
  once, Edit waits for the working-tree lock, and one editor per message. When
  a Reply agent cannot post (its ceiling forbids it), the runner posts its final
  message; when nothing comes back, the runner posts the failure with its
  reason. Re-firing is a new reply, never a retry loop. The run's instructions
  are `scripts/mention-prompt.md`. Before a Claude run it checks the CLI's
  login (`MENTION_CLAUDE_ACCOUNT` names the account that must pay; another one
  stops the run). After an Edit run it runs ESLint and `ds:check` on the files
  that run changed and posts the result in the thread. While an agent is queued or
  working, the runner marks the comment (`PUT/DELETE
  /api/review-bridge/comments/<id>/agent-run`): the thread shows the agent's
  line with a spinner, the pin a turning badge and the drawer card a pill. A
  mark from a runner that died expires after 50 minutes.
  `/api/review-bridge/dispatch-queue` reads the same settings as a read-only
  view and has no consumer.
- Attachments are raster only (PNG, JPEG, GIF, WebP, AVIF). Any other data URI
  answers 415: an SVG is a document that can run script on the origin.
- The Review Mode reads the comment list once on load and polls `/version`
  every 4 s only while a Review surface is open: the mode itself, its drawer, or
  a comment thread. Each opening reads the list again, and so does each new
  `?reviewCommentId=` (a permalink reached by client navigation). Under
  `?chrome=0` it neither reads on load nor polls. The poll pauses while the tab
  is hidden.
- The user approves or rejects afterwards from the inbox (`/auis/styleguide/review`)
  or the dashboard (`/auis/review-bridge`).

Hierarchy: the local session is always an **admin**. When a deployment enables
authentication, `admin` / `reviewer` / `agent` roles are resolved in
`kit/server/src/review/session.ts`; agents authenticate with
`x-bridge-agent-token` against `BRIDGE_AGENT_TOKEN`.

### State Mode

State Mode shows **every scenario of every screen** side by side and lets the
user switch a screen's state in place (⌘⇧S or the floating dot → Modes). The
rule that makes it work: **the URL is the source of truth.** The toolbar only
writes and clears query params; the registry (`lib/auis-states/registry.ts`) is
the map of those params.

Registry entries declare, per route: `axes` (a query param each, built with
`axisFromRecord<Union>` so an unlabeled union member fails `npm run typecheck`),
optional shared axes reused by reference, `interactions` (`?ge=` click recipes
replayed by `FlowStateDriver` — `t:<text>` clicks the first clickable whose text
matches, `c:<css>` clicks a selector, `pt:<text>` and `pc:<css>` point at a
target without clicking it, `w:<ms>` waits, steps joined by `>>`), and
`previewPath` when the route has a dynamic segment. An interaction whose target
exists only in one scenario (edit mode, a wizard step) declares it in `params`,
as values of the screen's own axes. Picking an interaction in State Mode opens
the scenario it is validated in (its `params` and the `previewPath` query, the
other axes at their default) and the `?ge=` in one navigation, after closing
what the previous interaction left open (`lib/auis/geLeftovers.ts`), so it runs
with the other axes on any value. ⌘⇧→ and ⌘⇧← (Ctrl outside macOS) step to the
next and the previous interaction of the screen. Labels are unique per screen, and
`lib/auis-states/__tests__/registry.test.ts` rejects a param that is not an axis
or a value outside its options. `matchScreenStates` returns
the first matching entry, deepest first.

A `?ge=` recipe replays on its own inside the states matrix, the UX-flow
previews (same-origin iframes) and on in-app navigation (State Mode). A link
opened from outside — pasted, shared, a new tab — shows "This link replays
clicks on this screen" and waits for **Replay**, so a link sent to someone never
clicks inside their session. No step ever clicks a destructive action (delete,
remove, pay, sign out). Each run records its progress on `<html>` (`data-ge-status`:
`awaiting`, `driving`, `done`, `failed`, plus `data-ge-failed-step` and
`data-ge-fail-reason`), and a headless script that sets
`window.__auisGeAutoplay = true` with `addInitScript` skips the Replay click — a
URL cannot set it. A new run stops the previous one before its next click. The
element of the last step with a target carries `data-ge-target`, so whoever
photographs the screen after a recipe knows where it ended.

In the main window an animated cursor (`lib/auis/geCursor.ts`) travels to the
target of each step and shows the click. It leaves from the last point the
person clicked (the interaction picked in the menu, or the Replay button),
respects `prefers-reduced-motion`, and is absent in the states matrix, the
UX-flow previews and headless runs, where the recipe keeps its usual pace.

Two implementation patterns for a screen:

- **Pattern A (server-thin):** the page maps `searchParams` to initial props and
  derives a `key` from the state params, remounting the client component on
  every change.
- **Pattern B (client):** the page reads the params with `useScreenStateOverride`,
  derives the scenario during render and wraps the screen in `Suspense`. Never
  copy the override into `useState`.
- **Flows that mirror their live step into the URL** (wizards): the remount is
  decided by `useMirroredScenario` (`lib/auis-states/useMirroredScenario.ts`),
  not by a server `key` — the server only sees the last navigation.

A screen whose live flow keeps its step in React state has no address to
register: every pin and every scenario collapses onto the bare path. Making the
real flow write the params is a task of its own —
[`docs/screen-url-mapping.md`](docs/screen-url-mapping.md) has the pattern and
the traps it already sprung. The toolbar and Review Mode read the live address
(`useLiveLocation`), so a `replaceState` write is seen at once.

`/auis/states/example` is the worked Pattern B example (`app/auis/states/example/`).
`auis-update-states` keeps the registry honest after a page changes; the matrix
reads it through `/api/screen-states`, and `npm run states:pdf` prints it.
`npm run states:list -- <route>` prints the URL of every scenario of a route
(no server needed), and `npm run states:smoke` opens each one on the dev server,
runs each recipe and fails on a console error, a hydration error or a step that
does not find its target (`--only <text>` narrows it; known noise lives in
`scripts/states-smoke-baseline.json`). All three, and `auis-deslop`, build the
addresses with `lib/auis-states/scenarios.ts`.

## Architecture Rules

- `AGENTS.md` is the source of truth for agent rules.
- `PRODUCT_CONTEXT.md` is the product context, voice, and vocabulary source.
- Do not create tokens outside the foundation skill.
- Do not create official components without the `Au` prefix.
- Do not use `components/playground` as AI staging.
- Do not expose the dev server (and with it the bridges) on the LAN or bind it
  to `0.0.0.0`.
- Do not use `.next/`, `.agents/`, `.claude/worktrees/`, `node_modules/`, or
  runtime data as architecture sources.

## Relationship to the Product

Auis exists to accelerate product building without breaking the design
system. The expected loop is:

1. build with real components;
2. register reusable patterns in the styleguide;
3. map relevant journeys as UX flows and register every screen state;
4. review with visual comments;
5. let agents apply scoped changes with enough context;
6. have the user approve the final result.
