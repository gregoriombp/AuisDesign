# AGENTS.md

Conventions for any AI Agent (Claude Code, Codex, Cursor, etc.) working in this repository. **This is the single source of truth — read it before starting.** It holds the complete rules; `CLAUDE.md` is a thin pointer back here (Claude Code auto-loads `CLAUDE.md` and lands on these same rules). **Keep every rule HERE — never add rules to `CLAUDE.md`**, so the two can never diverge.

> For product context (what Auis is, voice, vocabulary) see `PRODUCT_CONTEXT.md`. For styleguide page structure see `docs/`. The conventions, tokens, stack rules and skills below are authoritative.
>
> **Before building anything, open [`docs/component-map.md`](docs/component-map.md)** — the index of "I need X → use Y → import path → when not to". It has **two layers**, and the distinction matters: **Layer A** is the 26 `Au*` in `components/ui/` — the UI the **Auis builder itself** is made of (the Edit and State modes, the hub and styleguide, Auis's own mark, and the primitives those stand on; the Review Bridge chrome ships apart as `@auis/ui` in `kit/ui`, with its own copies — changing an `Au*` here does not change it). They are importable and reusable, but they are not a catalog for your product. Five more ship one tier up as **Patterns** — `AuAppShell`, `AuSideNav`, `AuPromptComposer`, `AuDropzone`, `AuWorkflowCanvas` — composed starting points the builder itself does not use; adopt them or ignore them. Beyond those Auis ships no product chrome: no header, no nav rail, no notifications panel, no AI copilot. **Layer B** — your product's own components — **ships empty on purpose**; you populate it with the `auis-component` skill. So the map is the fastest way to find the right `Au*` **and** to see, honestly, when a thing doesn't exist yet and you have to build it.
>
> Continuing the design-system cleanup? Read [`docs/ds-cleanup-plan.md`](docs/ds-cleanup-plan.md) (what's done, what's left, how to resume) and run `npm run ds:check` for the live debt count.
>
> Turning the Review Bridge into installable packages (`kit/`: `@auis/core`, `@auis/server`, `@auis/next`, `@auis/ui`)? Read [`docs/review-bridge-packages-plan.md`](docs/review-bridge-packages-plan.md) — waves, status, gates and how to resume.

## Context hygiene for agents

- Treat this file as the highest-priority repo instruction. `CLAUDE.md` only
  redirects here.
- External memories (`~/.claude/.../memory/MEMORY.md`, Cursor memories, chat
  summaries) are advisory only. If they conflict with this repo, this file wins.
- Use current repo docs over external memories. Current local development is
  loopback-only, and the active Auis surfaces are listed in `AUIS.md`.
- Do not scan ignored/generated folders for product context: `.next/`,
  `.agents/`, `.claude/worktrees/`, `node_modules/`, `output/`,
  `review-bridge/data/`, and `flow-bridge/data/`.
- Keep new instructions short and canonical. Prefer updating this file or
  `PRODUCT_CONTEXT.md` over creating new memory/docs files.
- `figma/` holds the Figma agent versions of four skills, uploaded to the
  Figma Community. They are not skills for this repository: work on code
  through `skills/`. After editing a file in `figma/`, update the published
  skill in Figma (`figma/README.md` says how).

## Hard rules

### 1. `Au` prefix on every new design system component

Every design system component **must** start with `Au`. No exceptions within the DS scope.

**Required pattern:**

| Item | Convention |
|---|---|
| File name | `Au[Name].tsx` (PascalCase) |
| Export name | `export function Au[Name](...)` or `export const Au[Name] = ...` |
| Official destination | `/components/ui/Au[Name].tsx` |
| Official showcase | `/app/auis/styleguide/components/au-[name]/page.tsx` |
| Navigation entry | `navigation.ts` with descriptive `name` (e.g. `"Dropdown Menu"`) and `href: "/auis/styleguide/components/au-[name]"` |

> **Showcase href convention:** Legacy components (built before this rule) live at
> `/auis/styleguide/components/[name]/` (today only `icon/`). New components
> go to `/auis/styleguide/components/au-[name]/`. **Never rename existing showcase
> folders** — doing so breaks live routes. The `name` field in `navigation.ts` uses
> descriptive labels, not the raw `Au[Name]` identifier.

> **Styleguide family hubs:** when a component family has more than one concrete
> implementation or variant page (for example `Tables` → `AuTable`, `Data table`,
> `Members table`; `Modals and dialogs` → `AuModal`, `Connect modal`, `Welcome modal`),
> keep one parent entry in the sidebar and list the concrete items as
> `children` in `navigation.ts`. The parent page must show all concrete items
> inline before long API guidance. Put "when to use / when not to use" guidance
> near the end as a table, not as top-of-page cards. Do not create duplicate
> top-level sidebar entries for family members.

**Correct examples:**

```
components/ui/AuButton.tsx
components/ui/AuCard.tsx
components/ui/AuMentionChip.tsx
app/auis/styleguide/components/au-dropdown-menu/page.tsx
```

**Wrong examples (do not do this):**

```
components/Button.tsx                    ← the `components/` root is not the DS zone
components/ui/button.tsx                 ← this is the shadcn primitive, not the DS wrapper
components/ui/MyButton.tsx               ← no prefix
components/ui/au-button.tsx              ← file must be PascalCase
```

**`Au[Name]` wraps a shadcn primitive — going forward.** (Reality today: of the **31**
`Au*` that ship, two wrap a lowercase primitive (`AuMentionChip` → `badge.tsx`,
`AuRadioGroup` → `radio-group.tsx`);
9 use `@radix-ui/*` directly (`AuButton`, `AuCheckbox`, `AuDropdownMenu`, `AuModal`,
`AuProgress`, `AuSheet`, `AuTabs`, `AuToggle`, `AuToast`); `AuWorkflowCanvas` wraps
`@xyflow/react` (no shadcn primitive exists for a node canvas); the rest are hand-rolled in
Tailwind + tokens. Treat "wraps a primitive" as the target for NEW components and as on-touch
debt for existing ones — open any `Au*` before assuming it's a thin wrapper.)

The flow for new components:

1. **Look up the shadcn primitive** via MCP (`search_items_in_registries`, `view_items_in_registries`, `get_item_examples_from_registries`).
2. **Install** with `npx shadcn@latest add [name]`. The primitive lands in `components/ui/[name].tsx` (lowercase, CLI-generated).
3. **Create `components/ui/Au[Name].tsx`** next to it, importing the primitive. Apply Auis tokens, add brand variants (intents, sizes, ai-gradient, `Icon` slot, etc.).
4. Pages and features import **only `Au[Name]`**, never the raw primitive directly.
5. Showcase at `app/auis/styleguide/components/au-[name]/page.tsx` + entry in `navigation.ts`.

**Current repo state (known debt):**

shadcn is already initialized (`components.json` exists, `@radix-ui/*` packages are installed), but only **three** primitives are actually vendored today: `components/ui/badge.tsx`, `components/ui/popover.tsx` and `components/ui/radio-group.tsx`. There is no `button.tsx`, `card.tsx`, `table.tsx`, `chart.tsx` or `calendar.tsx` in this repo — **don't import one, it isn't there; install it first.** The existing `Au*` components were built before the decision to adopt shadcn — they use Radix directly or are hand-rolled in Tailwind. **This is known debt.** When you touch one of them:

1. Install the corresponding shadcn primitive (`npx shadcn@latest add [name]`) — it lands at `components/ui/[name].tsx` (lowercase).
2. Refactor the `Au[Name].tsx` to import and wrap the primitive.
3. Preserve the existing props API to avoid breaking pages that already use it.

New components from now on follow the correct flow from day one (primitive + wrapper).

### 2. Tokens are sacred

- Token authority: only `auis-design-system-foundation` (bootstrap from a reference) and `auis-foundation-update` (incremental, additive, reviewed) may create or change tokens. Any other skill, prompt, or manual edit **must not** add new tokens to `globals.css` (the `@theme` block or `:root`).
- Forbidden: `bg-[#hex]`, `text-[#hex]`, `p-[Npx]`, `border-[#hex]`, `rounded-[Npx]`, or any Tailwind arbitrary value for color / spacing / radius / shadow / typography.
- Allowed: Tailwind classes that reference existing tokens (`bg-primary`, `text-fg-primary`, `border-border`, `rounded-lg`, `shadow-sm`, etc.) and CSS variables (`var(--bg-canvas)`, `var(--accent-brand)`).
- If a token genuinely does not exist and the work requires it, **report it in the output** instead of creating it — the foundation skill is the only one authorized to extend the token set.

### 3. Components before code — compose, don't recreate

- **Step 0: open [`docs/component-map.md`](docs/component-map.md)** — the "I need X →
  use Y → import" index. It names the canonical component, the near-duplicates to avoid
  (which card, which table), and — just as important — it is explicit about what **does not
  exist**. Read its two layers: **Layer A** (the 26 `Au*` that ship — the builder's own UI)
  and **Layer B** (your product's components — empty until you build them). If your need
  isn't in Layer A, it is a Layer B component and you build it; don't guess an import.
  This is the single biggest lever against agents rebuilding what already exists — and
  against agents importing what was never here.
- Then check, in order:
  1. `/components/ui/Au*` (official — 31 components: 26 Layer A + 5 Patterns)
  2. `/components/ui/*.tsx` lowercase (shadcn primitives — only `badge.tsx`,
     `popover.tsx` and `radio-group.tsx` ship today; check if an `Au` wrapper exists
     before importing one)
- **Reuse > extend > create.** Extend or wrap an existing component when it's close;
  build from scratch *only* when nothing fits and the semantics are genuinely new.
  Never duplicate an existing component under a new name.
- **Compose from primitives (the recipe rule).** A bigger piece is a *recipe* of `Au*`
  primitives: a card / modal / page uses `AuButton` + `Icon` + `AuInput` — it does
  **not** re-implement a button, icon, or input inline, and never drops a raw `<svg>`
  or hardcoded glyph where `Icon` belongs. Dependency direction is one-way (see
  `docs/component-layers.md`): higher layers consume lower ones, never the reverse.

### 4. Stack & scope gotchas

- **Tailwind v4.** This repo is Tailwind **v4** (`@import "tailwindcss"` + `@theme` in `app/globals.css`; there is **no `tailwind.config.ts`**). Tokens live in the `@theme` block + `:root` CSS vars in `globals.css`. Enter/exit animations come from `tw-animate-css` (not `tailwindcss-animate`); container queries are core (no plugin). Dark mode is `@custom-variant dark` + the `.dark` class. PostCSS uses `@tailwindcss/postcss` (no autoprefixer — Lightning CSS handles prefixing). The `.claude/` dir is excluded from content-scan via `@source not`.
- **Icons.** Material Symbols Rounded via `components/ui/Icon.tsx` is the product/DS default. `Icon` uses optical defaults: visual `size` stays on the 12/16/20/24/28/32 scale, `opsz` clamps to 20..48, and small glyphs get firmer automatic `weight`/`grade` so they stay legible. Pass explicit `weight`, `grade`, `opticalSize` or `fill` only for a deliberate semantic/visual reason; `fill={1}` means active/selected, not "make it visible". Material Symbols is the **only** icon source in this repo — there is no icon-pack dependency for brand marks (`react-icons` is **not** installed; don't add it). Brand marks Material Symbols lacks (Visa/Mastercard/Slack/WhatsApp…) are third-party assets: per the "no product brand assets" rule below, they belong to the product's own asset dir and get passed in as props, not pulled from an icon pack in `components/ui/`. `lucide-react` only leaks in via CLI-generated shadcn primitives — don't reach for it in product code. **Never hand-roll a raw `<svg>` or hardcode a glyph for an icon — go through `Icon`** (raw `<svg>` is reserved for Auis's own mark — `AuLogo` — and for a genuinely custom animated visual, should you build one; `ds:check` exempts `*Logo.tsx` and `Icon.tsx` only, in `.auis/ds-check.json`).
- **No product brand assets ship with Auis.** The marks that *ship* in `public/` are Auis's own (`assets/brand/auis-wordmark.svg`, rendered by `AuLogo` in the builder chrome under `/auis/*`) and the official marks of the Review Bridge agents (`assets/agents/claude.svg`, `openai.svg`, `grok.svg` — the builder's operators, not your product's; the styleguide shows them from there, while the review chrome carries an inline copy in `kit/core/src/agentMarks.ts` so it shows them in any host, and a test keeps the two identical). The user's own logo lands in `public/assets/brand/` at runtime when they seed their brand through `/auis/welcome` (→ `/api/setup`, materialized by `auis-brand`) — that is the *product's* mark, not the builder's. There is **no** third-party logo registry and **no** brand-illustration set — those belong to the product you build with Auis, not to the builder. A design-system component in `components/ui/` must never hardcode a logo, and nothing in the repo may reference an asset that isn't in `public/`. If the product you're building needs third-party marks, curate them in that product's own asset dir and pass them in as props.
- **Motion is on by default — don't hand-roll it per element.** Interactive elements (`a, button, input, select, textarea, summary, label, [role=button|tab|menuitem|option|switch|checkbox|radio]`) get a smooth paint transition for free via a `@layer base` rule in `globals.css` (color/background/border/shadow/outline/decoration/fill/stroke at `--dur-fast`/`--ease-out`, with a `prefers-reduced-motion` guard). So a plain hover never needs `transition-colors` added by hand. Because it's in `@layer base`, component classes (`.au-btn`, `.au-card`…) and Tailwind `transition-*`/`duration-*` utilities both still override it — reach for those (or `var(--dur-*)`/`var(--ease-*)`) only for a *custom* motion (transform, opacity, a different curve/duration). Never blanket-animate `transform`/`opacity` globally — they're reserved for enter animations.
- **Overlays / suspended UI = always the `Au*` primitive, never hand-rolled.** Modal/dialog → `AuModal`; drawer / side panel → `AuSheet`; dropdown → `AuDropdownMenu`; mention → `AuMentionMenu`; toast → `AuToast`; popover → the sanctioned `popover` primitive. These carry **both enter AND exit** motion for free via Radix `data-state` + the motion tokens (`--dur-*`/`--ease-*`), with a `prefers-reduced-motion` guard. **Never hand-roll an overlay** (`fixed inset-0` + `{open && …}` or `if (!open) return null`): a raw conditional mount **unmounts instantly**, which kills the close transition — that's exactly why hand-made modals "open but don't close smoothly". For a **sequential modal** (wizard), pass `AuModal`'s `stepKey` prop (the body re-animates per step) instead of swapping content silently. `ds:check` flags hand-rolled overlays. There is **no** accordion/disclosure or tooltip primitive in this repo — if you need one, build it (Layer B) rather than hand-rolling an overlay inline.
- **No emoji.** Do not add emoji to product UI, styleguide documentation, generated diagrams, or agent-facing docs unless the user explicitly asks for one or a source asset already contains it.
- **Feature modules are out of DS scope.** App-feature folders under `components/` (today: `components/auis-edit/`, `components/auis-states/`, `components/auis/`) are NOT DS components — they *consume* `Au*` but are not themselves prefixed/wrapped/showcased. Don't rename them to `Au*` or migrate them.
- **The review chrome is a package, not a feature module.** It lives in `kit/ui` (`@auis/ui`) with its own small primitives in `kit/ui/src/primitives/` (`Button`, `Modal`, `Sheet`… — no `Au` prefix on purpose: they are the chrome's, not the product's design system, and `ds:check` does not scan `kit/`). It must install into apps that have none of Auis's components, so it never imports `@/components/ui/*`; `kit/__tests__/boundaries.test.ts` enforces it. See `docs/review-bridge-packages-plan.md`.
- **`ds:check` — the design-system check.** `npm run ds:check` (whole scope) or `npm run ds:check -- <file…>`; `--json` for machines. Exit codes are stable: `0` clean, `2` primary (`warn`) findings, `1` the scan failed. A deliberate exception gets a reason where it lives — inline (`// ds-check-disable-next-line <rule> -- <reason>`, `{/* … */}` in JSX; also `ds-check-disable-line`, and `ds-check-disable` for the whole file) or in `.auis/ds-check.json` (`ignoreRules`, `ignoreFiles`, `ignoreValues`, each with a mandatory `reason`). Never silence a finding without a reason, and never widen the config to make a warning go away. If the user deliberately asks for something off the rules, do it and record the exception with their reason.
- **The `ds:check` agent hook is optional and OFF by default.** Nothing installs it — not `npm install`, not `ds:check`. It exists for agents that drift from these rules (other agents, external hosts, people who clone the template); agents here already follow them. `npm run ds:hook -- on` writes it to `.claude/settings.local.json` (personal, gitignored, so per checkout; `off` removes exactly what it wrote; `status`; `AUIS_DS_CHECK_HOOK=0` mutes it): after each Edit/Write of a `.ts/.tsx/.css` file it reports only the objective breaks in that file (hardcoded color, arbitrary value, raw `<svg>`, hand-rolled overlay, raw primitive import), and at the end of the turn it runs every rule on the touched files and blocks **at most once** — it never blocks when `stop_hook_active` is set, so it cannot loop a headless run (e.g. an `@claude` mention run holding the working-tree lock). A session started before `on` may need a restart to load it.
- **Screen verification → Playwright MCP.** When you genuinely need to verify a rendered screen (visual check, "does this look right", regression after a UI change), drive the running app with the **Playwright MCP** (`playwright` server in `.mcp.json`): snapshot before acting, re-snapshot after the page changes, and screenshot to confirm the result. Only when a check is actually needed — not by default.

## Available skills

**Source of truth: `skills/<capability>/<name>/SKILL.md`** — that is the only
copy you ever edit. A `SKILL.codex.md` sits next to it where the Codex variant
genuinely diverges.

The discovery trees `.claude/skills/` (Claude Code) and `.agents/skills/`
(Codex/Cursor) are **generated** from that source by `npm run skills:sync`
(which also runs on `predev` and `postinstall`) and are gitignored. Editing
them does nothing: the next sync overwrites your change.

Invoke a skill via `/<name>`; some trigger by context. `skills/_legacy/auis-generate.md`
is a compatibility stub, not an active workflow.

**First-run / onboarding**

A freshly cloned Auis ships **deliberately empty** — neutral tokens, no brand, no
voice. The first-run flow turns it into *the user's* product. The hub (`/auis`)
shows a soft-gate "Welcome — set up your brand" card until setup is done; the
form lives at `/auis/welcome` and posts to the `/api/setup` route (Node runtime,
same filesystem idiom as `/api/page-edits` and `/api/review-bridge/comments`),
which writes the uploaded logo to `public/assets/brand/` and the brand overlay to
the gitignored `app/auis/_data/brand.runtime.json` (default lives in
`app/auis/_data/brand.ts`).

| Skill | When to use |
|---|---|
| `auis-setup` | The guided first-run **orchestrator** the welcome screen points at. It creates nothing itself — it **sequences** the three creators (`auis-brand` → `auis-foundation` → `auis-voice`), checking in between each, then flips setup to done. Use for "/auis-setup", "first-run setup", "I just filled the welcome form", "I cloned Auis, now what". |
| `auis-brand` | Establishes the product's **brand** — the app name, the one-line positioning, and the logo/mark — from the welcome intake, and wires `components/ui/AuLogo.tsx` / the brand config at the user's mark. The only skill that establishes brand (`auis-foundation` = tokens, `auis-voice` = voice; it touches neither). |

**Design System**
| Skill | When to use |
|---|---|
| `auis-design-system-foundation` | Bootstrap the DS from a visual reference / design source (may rewrite `globals.css`). One of two skills allowed to touch tokens. |
| `auis-foundation-update` | **Incremental, additive token updates** to the existing foundation (add/extend a scale, fill ramp gaps). No rebootstrap, no clobber; keeps `@theme`+`:root`+dark in sync. The other token-authorized skill. |
| `auis-new-component` | Add a new component to the DS using existing tokens (shadcn wrapper + showcase + nav). Always `Au*` in `components/ui/`. |
| `auis-new-page` | Build a full page from a screenshot/Figma/brief, reusing DS components. |
| `auis-design-system-audit` | Audit consistency (tokens/components/showcases/nav); optionally sync against a reference. |
| `auis-critique` | Design-quality and accessibility critique of one route (hierarchy, primary task, DS consistency, states, contrast, labels, headings, target size). Files each P0–P2 finding as an open Review Mode pin through `/api/review-bridge/*`; never edits code. Fix them afterwards with `auis-review-bridge-solve`. |
| `auis-affordance-audit` | Walks one route as a first-time user, hovering everything, and pins each static element that should explain or act: jargon with no explanation, a status you cannot change or learn why, an entity name with no link, something that looks clickable and does nothing. Read-only; reuses `auis-critique`'s probe and poster. Proposes no control the code does not already back. |
| `auis-simplify` | Strips one route or section to its essence (redundant elements, repeated information, nested boxes, competing actions). Writes a cut plan, then applies it with existing `Au*` and tokens in every State Mode state. |
| `auis-deslop` | Finds and cleans AI slop on a route in every State Mode state: an in-page probe (tiny text, contrast, em dash and filler in copy, nested boxes, `transition-all`, flat hierarchy…) sorts each finding by owner (route, `Au*`, foundation), fixes the route's own tells in place, and proves with `before`/`kept` that no link, button or field was lost. "strong" also fixes the `Au*` and the token, in a disposable worktree. |
| `auis-spotlight` | Raises one named section to the conviction the rest of the product has, with existing recipes, tokens and `Au*` only. Touches nothing outside the target. |
| `auis-motion` | Adds motion only where it explains feedback, state, continuity or one earned moment, with the `--dur-*`/`--ease-*` tokens, the `Au*` overlays that already animate, and a reduced-motion path for each animation. |
| `auis-foundation-health` | Read-only health check of `globals.css`: incomplete scales, channels out of sync, parallel alias ramps, loose hex, contrast of the existing fg/bg pairs (WCAG + APCA, light and dark), typography drift, font contract. Edits nothing; approved fixes go to `auis-foundation-update`. |
| `auis-update-states` | Register a screen's states in State Mode (`lib/auis-states/registry.ts`): axes (`?state=`, `?plan=`…), `?ge=` interactions, `previewPath`. Run after adding/removing a page state, modal, redirect or whole screen so `/auis/states` stays honest; `npm run states:smoke -- --only "<screen>"` then proves each recipe still finishes. Rules: `AUIS.md` → "State Mode" (the URL is the source of truth). |
| `shadcn` | Consult shadcn docs/registry/CLI for primitives. It is a support skill only: all repo rules above still win (`Au*` wrapper, existing tokens, Material Symbols by default). |
| `prose-sweep` | Audits, or on request cuts, comments and JSDoc that only restate the code, so agents keep invariants instead of stale prose. Support skill; reports unless asked to apply. |

**UX Flows** (`/auis/ux-flow` — hub + one page per flow at `app/auis/ux-flow/<slug>/page.tsx`, registered in `_data/flow-meta.ts`)

> **These three are legacy.** New flows go to the standalone [`auis-ux-flow`](https://github.com/gregoriombp/auis-ux-flow) skill: several journeys on one board, written as data files with a single-file viewer, in any repository (`npx skills add gregoriombp/auis-ux-flow`). The skills below still work, and are the way to maintain the flow pages that already live in this repo's hub.

| Skill | When to use |
|---|---|
| `auis-create-ux-flow` | Legacy. Create a NEW single-journey flow from a description / step list. |
| `auis-create-ux-flow-golden-eye` | Legacy (superseded by `auis-ux-flow`). Create a COMPILED, multi-scenario "golden eye" view — several journeys merged into one deduped graph with per-scenario focus lenses, as a self-contained page (template: `app/auis/ux-flow/example-golden-eye/page.tsx`). Use when the value is overlaying scenarios + toggling between them, not one linear path. |
| `auis-update-ux-flow` | Legacy. Register a structural update to an existing hub flow (+ changelog entry). |

**Content / UX Writing**
| Skill | When to use |
|---|---|
| `auis-ux-writing` | In-product UX-writing pass on a route / several routes / pasted links: reads the page's real strings, audits them against the Auis **product** voice (it solves, it doesn't sell — inspired by ElevenLabs + OpenAI), proposes rewrites with rationale, applies **text-only** edits after approval. NOT marketing voice (that's the global `auis-brand-voice`), NOT layout/structure (that's `ux-page-rework`). |

**Local bridges**
| Skill | When to use |
|---|---|
| `auis-review-bridge-solve` | Batch-resolve comments from the local Review Bridge queue (same-origin `/api/review-bridge/*`; `npm run dev` is the only prerequisite). Moves each resolved item to `in_review`; the user approves in the inbox. Mentions (`@claude`, `@grok`) are not a skill: with `AUIS_MENTION_TRIGGER=1` the write route itself opens the agent's CLI, under the ceiling set in the dot's Agents panel — see `AUIS.md` → "Review Comments" and `scripts/mention-prompt.md`. |
| `auis-flow-bridge-solve` | Apply UX-flow suggestions from `/api/flow-suggestions` (never the raw `flow-bridge/data/*.json`): materialize into `app/auis/ux-flow/<slug>/page.tsx`, then transition with the materialization receipt. |
| `auis-edit-bridge-solve` | Materialize Edit Mode ops (`/api/page-edits`) into real TSX after approval. |

The DS skills are **generic and Au-prefix-blind** — they emit `components/CustomWidget.tsx`-style output (root zone, no prefix, showcase at `components/[name]/`). So you MUST apply this file's convention on top of their output: rename → `Au[Name]`, move to `components/ui/`, showcase at `au-[name]/`, import only `Au*`.

**Routing — always use the local `auis-*` skill, NEVER the generic global homonym.** The session also exposes generic globals whose scope overlaps but which produce non-`Au` output in the wrong place:

| Intent | Use this | Avoid |
|---|---|---|
| Add a component | `auis-new-component` | `design-system-new-component` |
| Build a page | `auis-new-page` | `design-system-new-page` | 
| Bootstrap DS / tokens | `auis-design-system-foundation` | `setup-design-system-from-*` |
| Audit consistency | `auis-design-system-audit` | — |
| Critique design quality / accessibility of a route | `auis-critique` | `design:design-critique`, `design:accessibility-review` (they return a report; this files pins) |
| Revise in-product copy / microcopy | `auis-ux-writing` | `ux-copy` (generic, EN), `auis-brand-voice` (marketing voice) |
| Simplify, amplify or animate a screen | `auis-simplify`, `auis-spotlight`, `auis-motion` | Generic `distill`, `bolder`, `animate` skills installed globally (they do not know the `Au*` components, the tokens or State Mode) |
| Remove the AI slop of a screen | `auis-deslop` | Generic slop detectors installed globally (they read one URL, not every State Mode state, and do not know who owns the element) |

**Setup-only / neutralized skills (kept as a record, do NOT trigger).** Four generic
Au-blind skills survive on disk from the Auis initial setup, but their
`description` is neutralized so they no longer trigger: `setup-design-system-from-cla-design`
and `setup-design-system-from-reference` (one-time DS bootstrap — this repo is already
set up, don't re-bootstrap) and `design-system-new-component` / `design-system-new-page`
(superseded by the `auis-*` equivalents above). Always use the `auis-*`
skills for day-to-day work; these four are history, not active workflows.

## How the agent should combine skill + convention

When any skill suggests creating `MyComponent.tsx` in `components/`:

1. **Rename** to `AuMyComponent.tsx`
2. **Move** to `components/ui/`
3. **Update imports** across the codebase
4. **Create showcase** at `app/auis/styleguide/components/au-my-component/page.tsx`
5. **Register** in `navigation.ts`

The skill produces the skeleton; this AGENTS.md adjusts naming and destination.

## Common questions

**"Can I create a component without the Au prefix?"**
No. Every design system component is `Au*` in `components/ui/`. There is no
unprefixed staging area for design system components.

**"The component wraps a shadcn primitive — what's the file name?"**
The shadcn primitive lives at `components/ui/button.tsx` (generated by `npx shadcn add`). Your wrapper lives at `components/ui/AuButton.tsx` and imports the primitive. Pages import `AuButton`.

**"I found an unprefixed component at the `components/` root. Do I update it or create `Au[Name]`?"**
Create `components/ui/Au[Name].tsx` as a wrapper around the shadcn primitive. Replicate the existing behavior + current tokens + icons via `Icon`. Migrate usages page by page. The unprefixed file dies when nothing imports it anymore. (`AuButton` already exists — don't recreate it.)

**"A skill runs `npx shadcn@latest add button` — should I run it?"**
**Yes.** That's this repo's official path. The primitive goes to `components/ui/button.tsx` (lowercase). Then create/update `components/ui/AuButton.tsx` which imports that primitive and adds the brand layer (variants, sizes, intents, icon). Pages import only `AuButton`.

**"There's already an `AuButton.tsx` in the repo, but no shadcn primitive behind it. What do I do?"**
That's the current debt. When you need to touch that component, install the shadcn primitive (`npx shadcn add button`) and refactor `AuButton.tsx` to wrap it, preserving the same props contract so existing pages don't break.

## Imported Claude Cowork project instructions

How this repo expects agents and their tooling to be wired.

- Cursor project rules are represented by this `AGENTS.md` + thin `CLAUDE.md` pointer. Do not create a separate `.cursor/rules` source of truth.
- **`PRODUCT_CONTEXT.md` describes *your* product, not Auis.** It is a template: fill it in with your product's language and locale, its voice, its protected vocabulary, and its canonical copy corpus. The writing skills (`auis-ux-writing`, `auis-brand-voice`) read it and will produce generic copy until you do.
- MCP servers (all in `.mcp.json`): `figma` remote MCP (`https://mcp.figma.com/mcp`), `shadcn` (`npx shadcn@latest mcp`), `playwright` (`@playwright/mcp`, on-demand screen verification — see Stack & scope gotchas), and `mobbin` remote MCP (`https://mcp.mobbin.com/mcp`, UI-pattern reference). OAuth tokens stay in the user's local app storage and must never be copied into this repo.
- The `shadcn` skill lives at `skills/support/shadcn/` so Claude Code and Codex/Cursor share the same component-registry guidance. The repo-specific `Au*` and token rules in this file override generic shadcn guidance whenever they conflict.
- Cursor/Claude raw histories, workspaceStorage DBs, OAuth attempts, and extension state are not project instructions. Mine them for context when explicitly requested, but never commit them.
