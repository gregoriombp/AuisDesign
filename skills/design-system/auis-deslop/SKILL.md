---
name: auis-deslop
description: >
  Finds and cleans AI slop on one or more routes, in every State Mode state:
  runs the Auis slop probe, sorts each finding by its owner (the route, an
  Au* component, the foundation), fixes the route's own tells in place, and
  proves that no link, button or field was lost. Use for "/auis-deslop",
  "deslop", "it looks AI-generated", "remove the slop", "it looks generated".
argument-hint: "<route> [<route>…] [strong]"
---

# Auis Deslop — find and clean the slop of a route

Slop is what gives away a screen that was generated instead of designed: the
box inside a box, the tiny text, the em dash in the copy, the marketing filler,
the dot that pulses with nothing happening. This skill finds those tells with a
probe, separates what belongs to the route from what belongs to the design
system, cleans in place what is the route's, and proves that no link, button or
field disappeared on the way.

This skill **applies** the fixes. To only point at problems, use
`auis-critique`.

| Skill | Does |
|---|---|
| `auis-deslop` | Catalog of tells and a probe; fixes in place, without recomposing |
| `auis-simplify` | Cuts by judgment what does not earn its place; may reorganize |
| `auis-critique` | Points and pins; does not edit |
| `auis-ux-writing` | Decides the wording of material copy |
| `auis-motion` | Motion that is missing |

## Scope

- The requested routes, at the product's desktop viewport (1440×900), in every
  State Mode state (`npm run states:list -- <route>`), the `?ge=` interactions
  included. A route that is not in State Mode is checked at its URL only.
- By default the cleanup stays on the route and respects the design system's
  patterns. When the request says "strong", **strong mode** applies (its own
  section, after §4).

## The files of this skill

`deslop.mjs` and `slop-probe.js`, next to this file (`.claude/skills/auis-deslop/`
in Claude Code, `.agents/skills/auis-deslop/` in Codex and Cursor). The script
also reads the contrast check of `auis-critique` (`../auis-critique/critique-probe.js`).
Run it from the repository root:

```bash
deslop() { node --experimental-strip-types --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --import ./lib/__tests__/register-ts-loader.mjs .claude/skills/auis-deslop/deslop.mjs "$@"; }
deslop before <route…> --base http://127.0.0.1:<port>   # wiring, before editing
deslop scan   <route…> --base http://127.0.0.1:<port>   # probe and triage
deslop kept   <route…> --base http://127.0.0.1:<port>   # wiring, after editing
```

`--quick` uses only the default URL of each route. `--only <regex>` limits the
states by title or URL: on `kept`, it redoes only the states you touched (on
`before`, it records only those and replaces the list). Without `--base`,
`DESLOP_BASE` or port 3000 applies. Reports go to `output/deslop/<routes>/`
(ignored by git). The browser leaves localhost only for Google Fonts: without
them a screenshot shows the icon's name instead of the icon.

Prerequisites:

- **This** repository's dev server on the port (`npm run dev`). Without a
  server the script exits with 2.
- `playwright-core` (installed with the repository) and Chrome, or a Chromium at
  `PLAYWRIGHT_CHROMIUM_PATH`.
- Nothing leaves the machine: the probe runs inside the page, and no account
  or network service is involved.

## 1. Record the wiring

Before any edit:

```bash
deslop before <route…> --base …
```

It records, per state (the `?ge=` interactions included, except destructive
ones), the links, the names of buttons and tabs, the fields, the
`data-testid`s, the headings, and whether the State Mode recipe finished. It
also saves a screenshot of each state at 1440×900, light and dark, in
`output/deslop/<routes>/before/`. A route with many states takes minutes: run it
in the background and edit nothing until it ends.

Before changing a text, look for it in `lib/auis-states/registry.ts`: the
`?ge=` recipes click by visible text (`t:New item`), and the change breaks the
recipe.

## 2. Detect

```bash
deslop scan <route…> --base …
```

The report comes in groups, each finding with the screens it shows up on and
the group's reason. `scan.json` holds everything, including the states the
probe could not read whole.

What the probe reads in each state, after its recipe ends:

| Rule | Tell |
|---|---|
| `tiny-text` | Text below 11px, or 11px on running text |
| `low-contrast` | Text under WCAG 1.4.3 (the `auis-critique` probe) |
| `em-dash`, `marketing-filler`, `generic-action`, `slogan-cadence`, `emoji` | Copy tells in the rendered text |
| `repeated-text` | The same sentence printed in more than one place |
| `nested-box` | A bordered or shadowed surface inside another |
| `transition-all`, `infinite-animation` | Motion with no function |
| `gradient-text`, `gradient-control` | Gradient on a word or a control |
| `flat-hierarchy` | The main heading barely larger than the running text |
| `icon-tile-stack` | Three or more sibling cards that each open with an icon tile |
| `line-length` | Running text wider than about 90 characters per line |

The probe does not judge intent. Visit each URL from `states:list` in the
browser, the interactions included, and also look for:

- **A toast for what the screen already shows.** Visible success stays
  silent; a toast is for a failure and for an invisible effect.
- **A repeated primary:** more than one filled primary action on the screen, or
  two side by side. A modal counts as its own screen.
- **Echo:** the same fact (a count, a status, a date) printed in several places,
  or a subtitle that repeats the title.
- **A label that only announces** (`au-eyebrow`). The recipe exists; using it
  by reflex is the slop. Test: delete the line and reread. If only the name of
  what came below is lost, it goes.
- **A highlighted word** in color or weight inside a heading.
- **A decorative badge:** "Beta", "New" or a status dot with no status behind it.
- **A generic empty state:** "No results" without saying what is missing or the
  action that fills it.
- **Glow and gradient** outside the AI artifacts the system defines (a button and
  a card have no gradient unless the foundation gives them one).
- **Hover on everything:** every card lifts, an image grows, an element that
  does not act reacts to the pointer.

## 3. Triage

| Group | What to do |
|---|---|
| Fix on the route | Find the element in the code before fixing it (§4). If an `Au*` draws it with markup that has no `au-*` class, it moves to the Au* group |
| Open and decide | Open the screen and the code; the finding becomes "route", "Au*" or a discard with a reason |
| Structural | Report it with the file and the fix in one line. Do not rebuild: recomposing is `auis-simplify`'s or a redesign's |
| Au* component | Note the selector and the `Au*`. Never fix it from the route: the fix belongs to `auis-new-component`. First confirm in the code that an `Au*` renders the element: a route sometimes uses the `au-*` class directly, and then the finding is the route's |
| Foundation | Note one line for `auis-foundation-update`. Do not create or change a token |
| Discarded | A decision on purpose (text for screen readers only, the spinner of a loading state). If a discard looks wrong, say so |

The probe reads computed style, not intent. Check before fixing:

- **An "infinite" animation** that stays still at rest
  (`animation-play-state: paused` until hover or focus) does not pulse for
  nothing.
- **Box inside a box:** the selector points at the outer box. Find the inner
  one in the browser; a chat bubble, a field and media do not count.

Also not slop:

- The dot of an `AuPill` with a real status.
- Fictional prototype data: agent lines, sample names, simulated events. The
  script marks the text of `.ts` files as "Open and decide" for that reason.
  Touch only the text the interface writes.

## 4. Clean: only the material half

- **Copy:** an em dash becomes a comma, a period, a colon or a line break; the
  lone "—" of an empty cell stays. Marketing filler and generic actions go.
  Material text (a decision, a consequence, an error, a permission, a recovery)
  goes to `auis-ux-writing`: here you fix punctuation and cut filler, it picks
  the words.
- **A box inside a box made on the route:** the inner one becomes a divider or
  space. One card level per section.
- **Tiny text on the route:** running text goes up to `body-xs` or larger.
- **Motion:** `transition-all` becomes the list of properties; an animation
  with no function goes; durations come from the `duration-au-*` tokens (the
  rest is `auis-motion`'s).
- **Emoji** becomes an `Icon` or goes.
- A class passed to an `Au*` can lose to the `.au-*` rule: prefer a prop; with
  no prop, report the missing prop.

Never:

- recompose the layout, move a section, change the navigation;
- create or change a token, or change the API of an `Au*`;
- touch the wiring: `href`, `name`, `id`, `key`, `data-testid`, a handler, a
  route;
- add an action, text or section the screen did not have;
- clean outside the requested route.

Strong mode, below, lifts the first and the second line of this list. The
others always hold.

## Strong mode

On only when the request says "strong" (`/auis-deslop /orders strong`). It holds
for that run and ends with it: no other session inherits it.

**Where it runs.** In a disposable git worktree, with its own dev server, never
in the shared checkout. Strong mode changes `Au*` components and tokens that
other sessions use, and the worktree keeps the sessions apart. The script runs
with the current directory in the worktree and `--base` on its server. Every
command takes `--strong`.

**What changes in the triage.** The Au* group becomes "Fix in the Au*",
Foundation becomes "Fix in the token" and Structural becomes "Recompose". The
`scan` also marks the patterns the system allows that read as slop: a `·`
joining metadata and the `au-eyebrow` over a title.

**What the cleanup may do beyond §4:**

- **Fix the `Au*`.** The change applies to every screen that uses the
  component: find the uses (`grep -rn "<AuName"`), look at the showcase and the
  two or three screens that use it most, before and after. The API (props) does
  not change; that belongs to `auis-new-component`.
- **Fix a token or a recipe** (`app/globals.css`), in the light and dark
  channels, by the rules of `auis-foundation-update`. The "strong" request is
  the explicit token scope AGENTS.md requires, only for the token or the recipe
  that carries the slop.
- **Recompose the section:** move, merge and cut blocks, with the `Au*` and
  recipes that already exist.
- **Take off the screen a system pattern that only decorates:** the label that
  only announces, the dot, the tile. Changing the recipe itself (the
  `au-eyebrow` no longer uppercase, say) is a recipe change and follows the
  token item.

**What does not change:** the wiring (`before` and `kept`), the AGENTS.md
invariants (`Au*` and tokens, no arbitrary values, no emoji), `ds:check` with no
new `warn`, the wording of material copy through `auis-ux-writing`, the
product's typefaces (changing the brand's type is another decision), and the
areas out of scope.

**Extra checks:** the whole `npm run ds:check` (not only the route's files)
when you touched an `Au*` or a token, and screenshots of the showcase of each
`Au*` you touched.

**Delivery:** the worktree's branch with the diff, not pushed. The report lists
each `Au*`, token and recipe changed and the screens they reach. The person
integrates it.

## 5. Prove

```bash
deslop kept <route…> --base …
```

It reopens the states recorded by `before` and exits with 1 if a link, button,
field or `data-testid` is gone, or if a `?ge=` recipe that used to finish
stopped finishing. Restore it. If a button changed its name because the copy
changed on purpose, it shows as "gone": record the change in the report. A lost
heading is a warning, not a failure. The after screenshots go to
`output/deslop/<routes>/after/`, with the same names as the before ones.

Then:

- `deslop scan` again: the "Fix on the route" group is empty, or each item left
  has a reason.
- `npm run states:smoke -- --base http://127.0.0.1:<port> --only "<screen>"`
  when the cleanup changed text.
- Proportional checks: `npm run lint`, `npm run typecheck`, `npm test` when the
  area has tests, `npm run ds:check -- <files>`.
- Compare the screenshots of the states you touched, before and after, light and
  dark.

## 6. A cold read

Whoever cleaned is the worst reviewer of their own cleanup. Open a subagent
without this conversation and give it only the route and the paths of the
`after/` screenshots of the states you touched. Ask: "what on this screen still
looks machine-generated?". The answer starts with `clean` or `fix` and brings at
most five findings. Act on what is real and fits §4; the rest goes to the
report. One round only.

## 7. Report

```
Deslop: /orders (8 states, 2 interactions)
Fixed       4  em dash in 3 card titles, tiny text in the detail panel
Structural  1  flat type hierarchy on /orders/archive
Au*         3  AuTable: secondary line at 11px; AuToast: dots pulse at rest
Foundation  1  placeholder #71757c on #fbfbfd, 4.48:1 (needs 4.5:1)
Discarded   2  sr-only text of the chart; spinner of the loading state
Wiring      8/8 states whole
Cold read   clean
```

List each line of copy you changed, before and after.

## Keeping the probe honest

The rule ids in `slop-probe.js` are the contract with the triage in
`deslop.mjs`: change both together. After changing a rule, run
`deslop scan --quick` on two or three routes of the product and on
`/auis/states/example`, and compare the groups with the previous run before
trusting the new rule.
