#!/usr/bin/env node
/**
 * The auis-deslop script. Run it from the repository root, with `npm run dev`
 * up:
 *
 *   node --experimental-strip-types --import ./lib/__tests__/register-ts-loader.mjs \
 *     .claude/skills/auis-deslop/deslop.mjs scan /orders --base http://127.0.0.1:3000
 *
 * `before` records the wiring of each State Mode state (links, buttons, fields,
 * data-testid, headings) and a light and a dark screenshot; `scan` runs the
 * slop probe (slop-probe.js, next to this file) and the contrast check of the
 * auis-critique probe in every state, the `?ge=` interactions included, sorts
 * each finding by its owner (route, Au*, foundation) and adds the tells found
 * in the route's source; `kept` reopens the same states, saves the after
 * screenshots, and fails if a piece of wiring is gone or a `?ge=` recipe
 * stopped finishing. `--quick` uses only the default URL of each route;
 * `--strong` turns on the strong mode of SKILL.md in the triage.
 *
 * Uses playwright-core with the installed Chrome (channel "chrome"), or the
 * Chromium at PLAYWRIGHT_CHROMIUM_PATH. Exits 0 clean or with the report; 1 on
 * lost wiring (`kept`) or a failed run; 2 on wrong usage or no server.
 */
import { spawnSync } from "node:child_process"
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { DESTRUCTIVE } from "../../../kit/ui/src/review/revealTrail.ts"
import { GE_ATTR, GE_AUTOPLAY_GLOBAL, geRecipeBudgetMs } from "../../../lib/auis/geRecipe.ts"
import { matchScreenStates } from "../../../lib/auis-states/registry.ts"
import { screenScenarios } from "../../../lib/auis-states/scenarios.ts"

const HERE = dirname(fileURLToPath(import.meta.url))
const SLOP_PROBE = readFileSync(join(HERE, "slop-probe.js"), "utf8")
const CRITIQUE_PROBE_PATH = join(HERE, "..", "auis-critique", "critique-probe.js")
const VIEWPORT = { width: 1440, height: 900 }
const SETTLE_MS = 900
const RECIPE_MARGIN_MS = 5000

const argv = process.argv.slice(2).filter((arg) => arg !== "--")
const COMMAND = argv[0]
function flag(name, fallback) {
  const index = argv.indexOf(name)
  return index === -1 ? fallback : argv[index + 1]
}
const BASE = (flag("--base", process.env.DESLOP_BASE ?? "http://127.0.0.1:3000") ?? "").replace(/\/$/, "")
const QUICK = argv.includes("--quick")
// Strong mode: the request released the design-system patterns that read as
// slop, the fix inside the Au* and the token, and recomposition. Only in a
// disposable worktree (SKILL.md).
const STRONG = argv.includes("--strong")
const ROUTES = argv
  .slice(1)
  .filter((arg, index, all) => !arg.startsWith("--") && !["--base", "--only"].includes(all[index - 1]))
  .map(normalize)
// A regular expression over the state's title and URL: redo part of the list.
const ONLY = flag("--only", "")
const onlyMatch = (item) => !ONLY || new RegExp(ONLY, "i").test(`${item.title} ${decodeURIComponent(item.url)}`)

function normalize(input) {
  let path = input.trim()
  if (/^https?:\/\//.test(path)) path = new URL(path).pathname
  path = path.split("?")[0].split("#")[0]
  if (!path.startsWith("/")) path = `/${path}`
  if (path.length > 1 && path.endsWith("/")) path = path.slice(0, -1)
  return path
}

function withQuery(path, params) {
  const query = new URLSearchParams(params).toString()
  if (!query) return path
  return `${path}${path.includes("?") ? "&" : "?"}${query}`
}

function scenariosFor(route) {
  const entry = matchScreenStates(route)
  const list = entry ? screenScenarios(entry, route) : []
  if (!list.length) return [{ url: route, title: "Default" }]
  return QUICK ? list.slice(0, 1) : list
}

// A recipe that clicks a destructive action never runs: the replay refuses it too.
const replayable = (item) => !item.ge || !(DESTRUCTIVE.test(item.title) || DESTRUCTIVE.test(item.ge))

function slugOf(routes) {
  return routes.map((route) => route.slice(1).replace(/[^a-z0-9]+/gi, "-") || "root").join("+").slice(0, 80)
}

function outDir() {
  const dir = join("output", "deslop", slugOf(ROUTES))
  mkdirSync(dir, { recursive: true })
  return dir
}

async function loadChromium() {
  try {
    return (await import("playwright-core")).chromium
  } catch {
    console.error("deslop: playwright-core is not installed. Run `npm i -D playwright-core` and try again.")
    process.exit(2)
  }
}

async function launch() {
  const chromium = await loadChromium()
  const executablePath = process.env.PLAYWRIGHT_CHROMIUM_PATH
  return chromium.launch(executablePath ? { executablePath, headless: true } : { channel: "chrome", headless: true })
}

// Outside localhost, only Google Fonts: without them the screenshot shows the
// icon's name instead of the icon, and the type falls back to the system font.
const allowed = (url) => /^https?:\/\/(127\.0\.0\.1|localhost|fonts\.googleapis\.com|fonts\.gstatic\.com)(:|\/)/.test(url)

async function openPage(browser, dark) {
  const context = await browser.newContext({ viewport: VIEWPORT, colorScheme: dark ? "dark" : "light" })
  await context.route((url) => !allowed(url.href), (route) => route.abort())
  await context.addInitScript(
    ([name, theme]) => {
      window[name] = true
      try {
        window.localStorage.setItem("au-theme", theme)
      } catch {
        // Without localStorage the theme stays light, and so does the screenshot.
      }
      const apply = () => document.documentElement.classList.toggle("dark", theme === "dark")
      if (document.documentElement) apply()
      document.addEventListener("DOMContentLoaded", apply)
    },
    [GE_AUTOPLAY_GLOBAL, dark ? "dark" : "light"],
  )
  return context.newPage()
}

async function awaitRecipe(page, recipe) {
  const budget = geRecipeBudgetMs(recipe) + RECIPE_MARGIN_MS
  try {
    await page.waitForFunction(
      (attr) => ["done", "failed", "awaiting"].includes(document.documentElement.getAttribute(attr)),
      GE_ATTR.status,
      { timeout: budget, polling: 100 },
    )
  } catch {
    return "the ?ge= recipe did not finish"
  }
  const status = await page.evaluate((attr) => document.documentElement.getAttribute(attr), GE_ATTR.status)
  return status === "done" ? null : `the ?ge= recipe ended in "${status}"`
}

// Google Fonts sometimes hold `load` in headless Chrome: wait for the DOM, cap
// `load` and the fonts, and go on.
async function visit(page, item) {
  await page.goto(`${BASE}${withQuery(item.url, { chrome: "0" })}`, { waitUntil: "domcontentloaded", timeout: 45_000 })
  await page.waitForLoadState("load", { timeout: 15_000 }).catch(() => {})
  await page.waitForFunction(() => document.fonts.status === "loaded", null, { timeout: 8_000 }).catch(() => {})
  const problem = item.ge ? await awaitRecipe(page, item.ge) : null
  await page.waitForTimeout(SETTLE_MS)
  return problem
}

// ---------------------------------------------------------------------------
// scan: slop probe + triage by the element's owner
// ---------------------------------------------------------------------------

const COPY_RULES = new Set(["em-dash", "marketing-filler", "slogan-cadence", "generic-action", "repeated-text", "emoji"])
const STRUCTURAL_RULES = new Set(["flat-hierarchy", "icon-tile-stack", "line-length"])
// A class of an Au* component: its block (`au-pill`), a modifier
// (`au-pill--live`) or an inner element (`au-sheet__title`). The foundation
// recipes that share the prefix are caught before this rule.
const AU_INTERNAL = /(^|[\s.])au-[a-z0-9]+(-[a-z0-9]+)*(--[a-z0-9-]+|__[a-z0-9-]+)?\b/
// A recipe of the foundation (type or surface): its size or color is a token.
const FOUNDATION_RECIPE = /\bau-eyebrow\b|\bcaption\b/

/**
 * Decides who fixes each finding. Order matters: the known discards come
 * before the Au* rule, because a discard can also land inside an Au*.
 */
export function triage(finding, strong = STRONG) {
  const rule = finding.rule
  const selector = finding.selector ?? ""
  const snippet = finding.snippet ?? ""
  if (/\bsr-only\b/.test(selector) || /\bsr-only\b/.test(snippet)) {
    return { bucket: "discarded", reason: "Text for screen readers only, on purpose." }
  }
  if (rule === "infinite-animation" && finding.advisory) {
    return { bucket: "discarded", reason: "The spinner of a loading state is the state, not decoration." }
  }
  if ((rule === "tiny-text" || rule === "low-contrast") && FOUNDATION_RECIPE.test(`${selector} ${snippet}`)) {
    return strong
      ? { bucket: "token", reason: "A foundation recipe: fix the token, light and dark." }
      : { bucket: "foundation", reason: "A foundation recipe: one line for auis-foundation-update." }
  }
  if (rule === "low-contrast" && /^input\b|placeholder/.test(snippet)) {
    return strong
      ? { bucket: "token", reason: "Placeholder color of the system: fix the token, light and dark." }
      : { bucket: "foundation", reason: "Placeholder color of the system: one token, one line for auis-foundation-update." }
  }
  if (AU_INTERNAL.test(selector) || AU_INTERNAL.test(` ${snippet}`)) {
    return strong
      ? { bucket: "au", reason: "Inside an Au*: fix it in the component; every screen that uses it changes too." }
      : { bucket: "ds", reason: "Inside an Au*: note it for auis-new-component; the route does not fix it." }
  }
  if (rule === "tiny-text") {
    return { bucket: "route", reason: "Small type only on a chip, badge or counter; running text goes up to body-xs or larger." }
  }
  if (COPY_RULES.has(rule)) {
    return rule === "repeated-text" || rule === "slogan-cadence"
      ? { bucket: "judge", reason: "Read it on the screen: an echo or a slogan line goes; a deliberate repeat stays." }
      : { bucket: "route", reason: "Text: punctuation and cuts here; the wording of material copy is auis-ux-writing's." }
  }
  if (STRUCTURAL_RULES.has(rule)) {
    return strong
      ? { bucket: "recompose", reason: "Recompose the section with the Au* and the recipes that already exist." }
      : { bucket: "structural", reason: "Asks for recomposition: report it, do not rebuild." }
  }
  if (rule === "nested-box") {
    return { bucket: "judge", reason: "See whether the inner box is the route's (fix it) or an Au*'s (note it)." }
  }
  if (rule === "gradient-control") {
    return { bucket: "judge", reason: "A gradient on a control: keep it only if the system defines it." }
  }
  return { bucket: "route", reason: "" }
}

function dedupeKey(finding) {
  const verdict = triage(finding)
  // A token or a discard is the same finding on every screen: one line.
  if (verdict.bucket === "discarded") return `${finding.rule}|${verdict.reason}`
  if (verdict.bucket === "foundation" || verdict.bucket === "token") return `${finding.rule}|${verdict.reason}|${finding.detail ?? ""}`
  // The last two selector steps: the last alone joins different elements that
  // end in the same `span`.
  const tail = (finding.selector ?? "").split(/\s*>\s*|\s+/).slice(-2).join(">")
  const snippet = (finding.snippet ?? "").replace(/\d+/g, "#").slice(0, 80)
  return `${finding.rule}|${tail.replace(/:nth-of-type\(\d+\)/g, "")}|${snippet}`
}

// Tells in the code of the route's area. Sample data (`_data/`) and tests stay
// out; comments too.
const SOURCE_CHECKS = [
  {
    id: "em-dash",
    bucket: "route",
    test: (text) => /[\p{L}\p{N})}”] ?[—–] ?[\p{L}\p{N}(“$]/u.test(text),
    reason: "An em dash in copy: as a separator it becomes a colon or a line break; inside a sentence, a comma or a period. A lone '—' in an empty cell stays.",
  },
  {
    id: "marketing-filler",
    bucket: "route",
    test: (text) =>
      /\b(seamless(ly)?|effortless(ly)?|supercharge|unlock (the|your)|leverage|game[- ]chang|next[- ]level|cutting[- ]edge|revolutioniz|all[- ]in[- ]one|empower|world[- ]class)\b|potencializ|alavanc|revolucion|tudo em um só lugar|solução completa/i.test(text),
    reason: "Marketing filler in product copy: say what the screen does.",
  },
  {
    id: "generic-action",
    bucket: "route",
    test: (text) => /["'>]\s*(Learn more|Click here|Read more|Saiba mais|Clique aqui)\s*["'<]/.test(text),
    reason: "A generic action: the label says what happens.",
  },
  {
    id: "emoji",
    bucket: "route",
    test: (text) => /\p{Extended_Pictographic}/u.test(text.replace(/[©®™]/g, "")),
    reason: "Emoji in product UI (AGENTS.md): an Icon or nothing.",
  },
  {
    id: "transition-all",
    bucket: "route",
    test: (text) => /\btransition-all\b|transition:\s*all\b/.test(text),
    reason: "transition-all animates what it should not: list the properties (auis-motion).",
  },
  {
    id: "layout-transition",
    bucket: "judge",
    test: (text) => /transition-\[(width|height|top|left)\]|transition(-property)?:\s*(width|height|top|left)\b/.test(text),
    reason: "Animates width or height: prefer transform when the piece is yours.",
  },
  {
    id: "slogan-cadence",
    bucket: "judge",
    test: (text) => /\b(It'?s not|Not just|Não (é|são)) [^.]{1,40}\. (It'?s|É|São) /.test(text),
    reason: 'A slogan cadence ("It\'s not X. It\'s Y.").',
  },
  // From here on, strong mode only: patterns the system allows that read as slop.
  {
    id: "middot",
    strong: true,
    bucket: "route",
    test: (text) => /\S ·( |"|\}|$)|(^|"|\{) ?· \S/.test(text),
    reason: "A '·' joining metadata becomes a line break, a column or a comma.",
  },
  {
    id: "eyebrow-over-title",
    strong: true,
    bucket: "judge",
    test: (text) => /\bau-eyebrow\b/.test(text),
    reason: "Delete the line and reread: if only the name of what came below is lost, it goes.",
  },
]

function areaFiles(route) {
  const top = route.split("/").filter(Boolean)[0]
  if (!top) return []
  const roots = [join("app", top), join("components", top)].filter((dir) => existsSync(dir))
  const files = []
  const walk = (dir) => {
    for (const name of readdirSync(dir)) {
      const path = join(dir, name)
      if (statSync(path).isDirectory()) {
        if (name === "_data" || name === "__tests__" || name === "node_modules") continue
        walk(path)
      } else if (/\.(tsx|ts|css)$/.test(name) && !/\.test\./.test(name)) {
        files.push(path)
      }
    }
  }
  roots.forEach(walk)
  return files
}

// Strips line and block comments, including a block that spans lines (the JSX
// `{/* … */}`). A URL with `//` inside a string is lost, and that is fine: no
// check looks for a URL.
function stripComments(lines) {
  let inBlock = false
  return lines.map((line) => {
    let out = ""
    let rest = line
    while (rest.length) {
      if (inBlock) {
        const end = rest.indexOf("*/")
        if (end === -1) return out
        inBlock = false
        rest = rest.slice(end + 2)
        continue
      }
      const start = rest.indexOf("/*")
      const lineComment = rest.search(/(^|[^:])\/\//)
      if (lineComment !== -1 && (start === -1 || lineComment < start)) return out + rest.slice(0, lineComment + (rest[lineComment] === "/" ? 0 : 1))
      if (start === -1) return out + rest
      out += rest.slice(0, start)
      inBlock = true
      rest = rest.slice(start + 2)
    }
    return out
  })
}

function sourceFindings(files) {
  const found = []
  for (const file of files) {
    const lines = stripComments(readFileSync(file, "utf8").split("\n"))
    // A `.ts` file holds plenty of sample data (agent lines, event names): the
    // tell becomes "judge", not "fix".
    const sample = /\.ts$/.test(file)
    lines.forEach((code, index) => {
      if (!code.trim()) return
      for (const check of SOURCE_CHECKS) {
        if (check.strong && !STRONG) continue
        if (!check.test(code)) continue
        const bucket = sample && check.bucket === "route" ? "judge" : check.bucket
        const reason = sample ? `${check.reason} It may be sample data: fix only the text the interface writes.` : check.reason
        found.push({ id: check.id, bucket, reason, file, line: index + 1, text: code.trim().slice(0, 140) })
      }
    })
  }
  return found
}

function dsCheck(files) {
  const code = files.filter((file) => /\.(tsx?|css)$/.test(file))
  if (!code.length) return { findings: [] }
  const result = spawnSync("node", ["scripts/ds-check.mjs", "--json", ...code], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 })
  try {
    const report = JSON.parse(result.stdout)
    const list = report.findings ?? report.issues ?? []
    return { findings: list.filter((item) => (item.severity ?? item.level) !== "info") }
  } catch {
    return { findings: [], error: (result.stderr || "ds:check returned no JSON").trim().slice(0, 300) }
  }
}

async function serverUp() {
  try {
    const response = await fetch(`${BASE}/api/screen-states`)
    return response.ok
  } catch {
    return false
  }
}

const BUCKET_TITLES = {
  route: "Fix on the route",
  au: "Fix in the Au* (strong mode)",
  token: "Fix in the token (strong mode)",
  recompose: "Recompose (strong mode)",
  judge: "Open and decide",
  structural: "Structural (report, do not rebuild)",
  ds: "Au* component (note for auis-new-component)",
  foundation: "Foundation (note for auis-foundation-update)",
  discarded: "Discarded, with the reason",
}

async function probeStates(states) {
  const critique = existsSync(CRITIQUE_PROBE_PATH) ? readFileSync(CRITIQUE_PROBE_PATH, "utf8") : null
  const browser = await launch()
  const results = []
  try {
    const page = await openPage(browser, false)
    for (const item of states) {
      try {
        const problem = await visit(page, item)
        const slop = await page.evaluate(`(${SLOP_PROBE})()`)
        const contrast = critique
          ? ((await page.evaluate(`(${critique})()`)).findings ?? []).filter(
              (finding) => finding.rule === "contrast" && !finding.uncertain,
            )
          : []
        // The class list tells the triage whether a foundation recipe or an Au* draws the text.
        const classes = await page.evaluate(
          (selectors) => selectors.map((selector) => {
            try {
              return selector ? document.querySelector(selector)?.getAttribute("class") ?? "" : ""
            } catch {
              return ""
            }
          }),
          contrast.map((finding) => finding.anchorSelector ?? ""),
        )
        const contrastFindings = contrast.map((finding, index) => ({
          rule: "low-contrast",
          selector: finding.anchorSelector ?? "",
          snippet: `${finding.element}${classes[index] ? ` .${classes[index].split(/\s+/).filter(Boolean).slice(0, 6).join(".")}` : ""}`,
          detail: finding.detail,
        }))
        results.push({ item, problem, findings: [...slop.findings, ...contrastFindings], capped: slop.capped })
      } catch (error) {
        results.push({ item, problem: `navigation: ${error.message.split("\n")[0]}`, findings: [], capped: [] })
      }
    }
  } finally {
    await browser.close()
  }
  return results
}

async function scan() {
  const states = ROUTES.flatMap((route) => scenariosFor(route).map((item) => ({ ...item, route }))).filter(replayable)
  console.error(`deslop${STRONG ? " (strong mode)" : ""}: ${states.length} state(s), the ?ge= interactions included.`)

  const groups = new Map()
  const results = await probeStates(states)
  for (const { item, findings } of results) {
    for (const finding of findings) {
      const key = dedupeKey(finding)
      const group = groups.get(key)
      if (group) {
        group.urls.add(item.url)
        continue
      }
      groups.set(key, { ...finding, ...triage(finding), urls: new Set([item.url]) })
    }
  }

  const files = [...new Set(ROUTES.flatMap(areaFiles))]
  const source = sourceFindings(files)
  const ds = dsCheck(files)

  const report = {
    base: BASE,
    routes: ROUTES,
    scanned: results.map(({ item, problem }) => ({ url: item.url, title: item.title, problem })),
    capped: results.flatMap(({ item, capped }) => capped.map((entry) => ({ url: item.url, ...entry }))),
    browser: [...groups.values()].map((group) => ({ ...group, urls: [...group.urls] })),
    source,
    dsCheck: ds,
  }
  const dir = outDir()
  writeFileSync(join(dir, "scan.json"), `${JSON.stringify(report, null, 2)}\n`)

  for (const [bucket, title] of Object.entries(BUCKET_TITLES)) {
    const browser = report.browser.filter((item) => item.bucket === bucket)
    const code = source.filter((item) => item.bucket === bucket)
    if (!browser.length && !code.length) continue
    console.log(`## ${title}`)
    for (const item of browser) {
      if (bucket === "discarded") {
        console.log(`- ${item.rule}: ${item.urls.length} screen(s). ${item.reason}`)
        continue
      }
      const where = item.urls.length > 1 ? `${item.urls[0]} (+${item.urls.length - 1})` : item.urls[0]
      const tag = item.advisory ? " [advisory]" : ""
      console.log(`- ${item.rule}${tag}: ${where}`)
      console.log(`    ${(item.snippet ?? "").slice(0, 140)}`)
      if (item.detail) console.log(`    ${String(item.detail).slice(0, 140)}`)
      if (item.selector && item.selector !== "body") console.log(`    selector: ${item.selector.slice(0, 140)}`)
      if (item.reason) console.log(`    ${item.reason}`)
    }
    const byFile = new Map()
    for (const item of code) {
      const key = `${item.id}|${item.file}`
      byFile.set(key, [...(byFile.get(key) ?? []), item])
    }
    for (const items of byFile.values()) {
      const [first] = items
      const lines = items.map((item) => item.line)
      console.log(`- ${first.id}: ${first.file}:${lines.slice(0, 12).join(",")}${lines.length > 12 ? ` (+${lines.length - 12})` : ""}`)
      for (const item of items.slice(0, 2)) console.log(`    ${item.line}: ${item.text}`)
      console.log(`    ${first.reason}`)
    }
    console.log("")
  }
  if (ds.error) console.log(`ds:check did not run: ${ds.error}\n`)
  else if (ds.findings.length) {
    console.log("## ds:check (the route's area)")
    for (const item of ds.findings) {
      console.log(`- ${item.severity ?? item.level ?? ""} ${item.rule}: ${item.file}:${item.line} ${item.hint ?? item.message ?? ""}`.slice(0, 220))
    }
    console.log("")
  }
  const broken = report.scanned.filter((state) => state.problem)
  if (broken.length) {
    console.log("## States the probe could not read whole")
    for (const state of broken) console.log(`- ${state.url}: ${state.problem}`)
    console.log("")
  }
  if (report.capped.length) console.log(`Some rules hit the per-screen cap; scan.json lists them (capped).`)
  console.log(`Full report: ${join(dir, "scan.json")}`)
}

// ---------------------------------------------------------------------------
// before / kept: the wiring of each state, before and after the cleanup
// ---------------------------------------------------------------------------

// Runs in the browser. Digits become # so a count does not show as a lost
// button; Auis's chrome and the next dev overlay stay out.
function collectWiring() {
  const skip = (el) =>
    el.closest(
      "nextjs-portal, [data-auis-ui], [data-auis-review], [data-auis-edit], [data-auis-states], [data-auis-dot], [data-auis-portal], [data-auis-ge-cursor]",
    )
  const text = (value) => (value || "").replace(/\s+/g, " ").trim().replace(/\d+/g, "#").slice(0, 80)
  const nameOf = (el) => text(el.getAttribute("aria-label") || el.getAttribute("title") || el.textContent)
  const pick = (selector, map) =>
    [...new Set([...document.querySelectorAll(selector)].filter((el) => !skip(el)).map(map).filter(Boolean))].sort()
  return {
    links: pick("a[href]", (el) => el.getAttribute("href")),
    buttons: pick("button, [role=button], [role=tab], [role=menuitem], [role=switch]", nameOf),
    fields: pick("input:not([type=hidden]), select, textarea, [role=combobox], [role=textbox]", (el) => {
      const label = el.id ? document.querySelector(`label[for="${CSS.escape(el.id)}"]`) : null
      return text(el.getAttribute("name") || el.getAttribute("aria-label") || label?.textContent || el.getAttribute("placeholder") || el.id)
    }),
    testids: pick("[data-testid]", (el) => el.getAttribute("data-testid")),
    headings: pick("h1, h2, h3, h4, h5, h6, [role=heading]", (el) => text(el.textContent)),
  }
}

function wiringScenarios() {
  return ROUTES.flatMap(scenariosFor).filter(replayable).filter(onlyMatch)
}

function shotName(index, url, dark) {
  const slug = url.replace(/^\//, "").replace(/[^a-z0-9]+/gi, "-").slice(0, 60) || "root"
  return `${String(index + 1).padStart(3, "0")}-${slug}${dark ? "-dark" : ""}.png`
}

/**
 * Opens each state and returns its wiring. With `shotsDir`, also saves the
 * screenshot at 1440×900, light and dark.
 */
async function recordWiring(scenarios, shotsDir) {
  const browser = await launch()
  const states = {}
  try {
    if (shotsDir) mkdirSync(shotsDir, { recursive: true })
    const page = await openPage(browser, false)
    for (const [index, item] of scenarios.entries()) {
      try {
        const problem = await visit(page, item)
        states[item.url] = { title: item.title, ge: item.ge ?? null, problem, wiring: await page.evaluate(collectWiring) }
        if (shotsDir) await page.screenshot({ path: join(shotsDir, shotName(item.index ?? index, item.url, false)) })
      } catch (error) {
        states[item.url] = { title: item.title, ge: item.ge ?? null, problem: `navigation: ${error.message.split("\n")[0]}`, wiring: null }
      }
    }
    if (shotsDir) {
      const dark = await openPage(browser, true)
      for (const [index, item] of scenarios.entries()) {
        try {
          await visit(dark, item)
          await dark.screenshot({ path: join(shotsDir, shotName(item.index ?? index, item.url, true)) })
        } catch {
          // A dark screenshot that fails is only missing from the folder; the wiring is already recorded.
        }
      }
    }
  } finally {
    await browser.close()
  }
  return states
}

const HARD = ["links", "buttons", "fields", "testids"]
const LABELS = { links: "link", buttons: "button", fields: "field", testids: "data-testid", headings: "heading" }

// No spaces, punctuation or symbols: "Main path — #" and "Main path: #" are
// the same button with the punctuation cleaned. The icon name glued in front
// ("stacksOut of the path") is the Material Symbols ligature, which a screen
// reader does not read (Icon is aria-hidden): removing the icon does not change
// the button.
const squash = (value) =>
  value
    .replace(/^[a-z]+(?:_[a-z]+)*(?=[A-ZÀ-Ý#\d])/, "")
    .toLowerCase()
    .replace(/[\s\p{P}\p{S}]+/gu, "")

/**
 * The after item that is the before item with other text: a punctuation-only
 * change, or a whole line used as a button (60 characters or more) that starts
 * the same and changes at the end, where a live status lives.
 */
function counterpart(item, list) {
  const key = squash(item)
  return list.find((other) => {
    const candidate = squash(other)
    if (candidate === key) return true
    return item.length >= 60 && other.length >= 60 && candidate.slice(0, 30) === key.slice(0, 30)
  })
}

async function before() {
  const scenarios = wiringScenarios()
  const dir = outDir()
  const states = await recordWiring(scenarios, join(dir, "before"))
  const file = join(dir, "before.json")
  writeFileSync(file, `${JSON.stringify({ base: BASE, routes: ROUTES, scenarios, states }, null, 2)}\n`)
  const failed = Object.entries(states).filter(([, state]) => !state.wiring || state.problem)
  console.log(`deslop before: ${scenarios.length} state(s) recorded in ${file}; screenshots in ${join(dir, "before")}.`)
  for (const [url, state] of failed) console.log(`  already broken before: ${url} (${state.problem})`)
}

async function kept() {
  const dir = outDir()
  const file = join(dir, "before.json")
  if (!existsSync(file)) {
    console.error(`deslop kept: ${file} is missing. Run before first, before editing.`)
    process.exit(2)
  }
  // Rereads the recorded list: a `kept --quick` after a full `before` must not
  // count a state it did not open as lost wiring.
  const saved = JSON.parse(readFileSync(file, "utf8"))
  // The index in the whole list names the screenshot: after matches before.
  const scenarios = saved.scenarios.map((item, index) => ({ ...item, index })).filter(onlyMatch)
  const recorded = Object.fromEntries(scenarios.map((item) => [item.url, saved.states[item.url]]).filter(([, state]) => state))
  const now = await recordWiring(scenarios, join(dir, "after"))
  writeFileSync(join(dir, "after.json"), `${JSON.stringify({ base: BASE, routes: ROUTES, scenarios, states: now }, null, 2)}\n`)
  let hardMissing = 0
  let renames = 0
  for (const [url, state] of Object.entries(recorded)) {
    if (!state.wiring) continue
    const after = now[url]
    if (!after?.wiring) {
      console.log(`✖ ${url}: did not open after the cleanup (${after?.problem ?? "not in the list"})`)
      hardMissing += 1
      continue
    }
    // A State Mode recipe that ran and stopped: its step clicks a text the cleanup changed.
    if (!state.problem && after.problem) {
      console.log(`✖ ${url}: ${after.problem}; does a ?ge= step click a text that changed?`)
      hardMissing += 1
    }
    for (const kind of Object.keys(LABELS)) {
      const missing = state.wiring[kind].filter((item) => !after.wiring[kind].includes(item))
      for (const item of missing) {
        const renamed = counterpart(item, after.wiring[kind].filter((other) => !state.wiring[kind].includes(other)))
        if (renamed) {
          renames += 1
          console.log(`! ${url}: ${LABELS[kind]} renamed: ${item} → ${renamed}`)
          continue
        }
        if (HARD.includes(kind)) hardMissing += 1
        console.log(`${HARD.includes(kind) ? "✖" : "!"} ${url}: ${LABELS[kind]} gone: ${item}`)
      }
    }
  }
  console.log(`Screenshots: ${join(dir, "before")} and ${join(dir, "after")}.`)
  if (renames) console.log(`${renames} rename(s): check that each came from the cleanup and list it in the report.`)
  if (hardMissing) {
    console.log(`\ndeslop kept: ${hardMissing} piece(s) of wiring or recipe lost. Restore them, or record in the report what changed on purpose.`)
    process.exitCode = 1
    return
  }
  console.log(`deslop kept: the wiring of ${Object.keys(recorded).length} state(s) is whole.`)
}

async function main() {
  if (!["scan", "before", "kept"].includes(COMMAND) || !ROUTES.length) {
    console.error("usage: deslop.mjs scan|before|kept <route> [<route>…] [--base http://127.0.0.1:3000] [--quick] [--strong] [--only <regex>]")
    process.exit(2)
  }
  if (!existsSync("package.json") || !existsSync("scripts/ds-check.mjs")) {
    console.error("deslop: run it from the repository root.")
    process.exit(2)
  }
  if (!(await serverUp())) {
    console.error(`deslop: ${BASE}/api/screen-states did not answer. Is this repository's dev server running on that port?`)
    process.exit(2)
  }
  if (COMMAND === "scan") await scan()
  if (COMMAND === "before") await before()
  if (COMMAND === "kept") await kept()
}

main().catch((error) => {
  console.error(error?.message ?? error)
  process.exit(1)
})
