# Architecture — Auis

How the pieces fit together. For code conventions (`Au` prefix, tokens, component-lookup order) the source of truth is [`../AGENTS.md`](../AGENTS.md); for the product's mental model, [`../AUIS.md`](../AUIS.md).

For the provenance boundary—what was restored from the original private host and
what remains intentionally product-owned—see
[`EXTRACTION-AUDIT.md`](EXTRACTION-AUDIT.md).

## Overview

Auis is a **Next.js product** (not documentation): the design system runs alongside the app, the screens are navigable, the flows are code, and comments become a work queue for agents. Four pillars:

1. **Design system as code** — primitives in `components/ui/`, tokens in `app/globals.css`, documented in the styleguide.
2. **Builder by composition** — new screens start from existing components; a reusable pattern becomes an official component.
3. **Review/Edit/State as modes** — comments and visual edits carry route/target context, so agents resolve them with enough context; screen states are URL params, so every scenario is a deep link.
4. **Skills as an execution contract** — agents follow the repo's rules via skills instead of inventing structure.

## Surfaces (routes)

| Surface | Route | Role |
|---|---|---|
| Welcome | `/auis/welcome` | First-run setup (project name, one-liner, logo) → `/api/setup`; soft-gated from the hub until configured |
| Styleguide | `/auis/styleguide` | Living foundations and component showcases; Layer B grows with the product |
| Review Bridge (dashboard) | `/auis/review-bridge` | Inbox of Review Mode comments; flow suggestions at `?view=suggestions`, team at `?view=team` |
| Review Inbox | `/auis/styleguide/review` | Inbox for Review Mode comments |
| UX Flow hub | `/auis/ux-flow` | Gallery + sidebar; one page per flow (`/auis/ux-flow/<slug>`) with the editor, comments, suggestions and compiled views |
| State Mode matrix | `/auis/states` | Every registered screen in every URL-driven state; `npm run states:pdf` exports it |
| Projects | `/auis/projects` | Workbench for imported screens/projects |
| Design System Tweaks | `/auis/design-system-tweaks` | Controlled token experiments; off the hub and the Auis menu, opens by URL |
| Roadmap | `/auis/roadmap` | Non-authoritative parking lot for builder ideas; off the hub and the Auis menu, opens by URL |

## Component layers

Dependency is **one-way** (upper layers consume lower ones — see [`component-layers.md`](component-layers.md)):

- **Builder chrome** — the review chrome is the `@auis/ui` package in `kit/ui` (canvas, pins, popovers, command menu, drawer, toolbar; mounted by `components/auis/AuisReview.tsx`), `components/auis-edit/` (toolbar, inspector, controls), `components/auis-states/` (State Mode provider + toolbar), `components/auis/` (AuisMenu, AuisBar, ModeFamilySwitch, FlowStateDriver). The root layout mounts Review, Edit, State Mode, the state driver, and the dot globally; the three modes are mutually exclusive.
- **Primitives** — `components/ui/` (30 `.tsx`: **26** `Au*` + `Icon.tsx` + three shadcn primitives, `badge.tsx`, `popover.tsx` and `radio-group.tsx`): the subset the Edit and State chrome imports (`AuButton`, `AuModal`, `AuSheet`, `AuDropdownMenu`, `AuInput`, `Icon`, …), plus the Review Bridge's own surfaces (`AuMentionMenu`/`AuMentionChip`) and Auis's mark (`AuLogo`). The review chrome carries its own copies in `kit/ui/src/primitives/`, so it installs into apps without these. The origin product's full catalog was **not** brought over.
- **State/logic** — the review side lives in the kit: `kit/ui/src/review/` (store, hooks, reveal trail, voice, AI assist) and `kit/core/src/` (element anchoring, element context, client storage); then `lib/auis-edit/`, `lib/auis-states/` (registry, store, `useScreenStateOverride`, `useMirroredScenario`), `lib/hooks/`.
- **Review Bridge packages (`kit/`)** — being extracted so a host can install only the Review Bridge ([`review-bridge-packages-plan.md`](review-bridge-packages-plan.md)). `@auis/core` (`kit/core`) holds the shared domain: comment types, the agent registry and runtime, the command parser, skills, reviewer handles. `@auis/server` (`kit/server`) is the bridge server with no framework in it: one `handle(Request)` for every endpoint, plus the fs document store shared by the bridges. `@auis/next` (`kit/next`) plugs it into Next, and `@auis/next/client` gives the chrome Next's router. `@auis/ui` (`kit/ui`) is the review chrome. The app imports them through `tsconfig` paths; `kit/__tests__/boundaries.test.ts` keeps core and server free of the app, Next and React, and the chrome free of the app and Next.

## Bridges (runtime)

```
Review Mode (UI)  ──creates comment──▶  /api/review-bridge/*  ──▶  review-bridge/data/*.json
                                                  │
   an agent reads it: auis-review-bridge-solve, or the CLI run the mention  ◀───┘
   trigger opened (mention.ts → kit/server/bin/mention-run.mjs, local dev only)
                                                  │
                     resolves → marks in_review → you approve/reject in the inbox
```

- **Review Bridge** — **serverless**: one catch-all route, `app/api/review-bridge/[...path]/route.ts`, hands every `/api/review-bridge/*` request to `@auis/server` (`kit/server/src/review/handler.ts` routes it), which persists to `review-bridge/data/` through the doc store in `kit/server/src/docstore` (atomic writes + lock). Roles admin / reviewer / agent are resolved in `kit/server/src/review/session.ts` (always admin locally; `x-bridge-agent-token` for agents when a deployment enables auth). Agents are `claude`, `grok` and `codex` (no engine yet); the dot's Agents panel stores on/off, ceiling (Reply / Edit) and model per agent in `agentSettings`, which gates the mention trigger (`kit/server/src/review/mention.ts`, `AUIS_MENTION_TRIGGER=1`) and `/dispatch-queue`.
- **Flow Bridge** — suggestions via `/api/flow-suggestions` → `flow-bridge/data/`, with an integrity layer (base revision/hash, materialization receipts, `409` on a stale base).
- **State Mode API** — `/api/screen-states` exposes `lib/auis-states/registry.ts` to the matrix page and the PDF script.
- **Edit Bridge** — non-destructive "ops" via `/api/page-edits` → `page-editor/data/`; `auis-edit-bridge-solve` materializes them into code.
- **Project Builds** — `/api/project-builds` feeds `auis-project-build-solve`.
- **Brand setup** — the `/auis/welcome` form posts to `/api/setup`, which writes the logo to `public/assets/brand/` and the brand overlay to `app/auis/_data/brand.runtime.json`; `auis-brand` (sequenced by `auis-setup`) materializes that intent into `PRODUCT_CONTEXT.md` and `AuLogo`.
- **Review AI** — `/api/review/transcribe` (voice → text) and `/api/review/suggest` (comment assist) give Review Mode its AI help. Both are server-only proxies to OpenAI, keyed by `OPENAI_API_KEY`, and call an LLM.

The `*/data/` directories are **runtime state** (gitignored), not source code.

## Skills system

```
skills/<cap>/<name>/SKILL.md            (Claude — canonical)
skills/<cap>/<name>/SKILL.codex.md      (Codex — only when it diverges; 8 cases)
        │  npm run skills:catalog                 │  npm run skills:sync
        ▼                                         ▼
skills/registry.json + CATALOG.md        .claude/skills/<name>/   (Claude Code)
                                         .agents/skills/<name>/   (Codex/Cursor; applies SKILL.codex.md)
```

- **Capabilities:** Design System (11), UX Flows (5), Bridges (3), Build & Handoff (3), Content (2), Support (7). **31 total.**
- **Platforms:** 30 on Claude+Codex, 1 Claude-only (`auis-edit-bridge-solve`).
- **Origin:** 6 generic (Cowork, "zeroed" core) + 18 repo-local (rich variants: onboarding, bridges, ux-flow, states, audit) + 7 support.
- `scripts/skills-sync.mjs` does a manual recursive copy (avoids permission-mode problems on restricted mounts) and applies the Codex variant where one exists.

## Stack

Next.js (App Router) · React 19 · **Tailwind v4** (`@theme` + `:root` in `globals.css`, no `tailwind.config`) · shadcn/ui (lowercase primitives + `Au*` wrapper) · Material Symbols via `components/ui/Icon.tsx` · Zustand · `@xyflow/react` (flows). MCPs in `.mcp.json` (figma, shadcn, playwright, and a UI-pattern reference server).

## Branding & theming

Auis ships **no brand assets for your product** — it is a builder, and your product doesn't exist yet. The marks that *ship* in `public/` are Auis's own (`assets/brand/auis-wordmark.svg`, rendered by `AuLogo` in the builder chrome as the default) and the official marks of the Review Bridge agents (`assets/agents/`: Claude, OpenAI, Grok — used by the styleguide; `ReviewAvatar` and the `@` menu show the identical inline copy in `kit/core/src/agentMarks.ts`, which travels with the package). No logo registry, no illustration set, no integration icons. `AuLogo` is the only component allowed to render a mark — and once a user seeds their brand through `/auis/welcome` (→ `/api/setup`, materialized by `auis-brand`), it renders **their** mark instead of Auis's, read server-side from `app/auis/_data/brand.ts` (the runtime overlay is gitignored). A component in `components/ui/` must never hardcode a mark, because it lands in *your* product. The tokens sit on a neutral baseline; theming for your own product is the `auis-foundation` skill.
