#!/usr/bin/env node
/**
 * states:smoke opens every State Mode scenario (each option of each axis, plus
 * the `?ge=` recipes) and every styleguide page on the dev server, and fails
 * on a console or page error. It catches the class of bug that tsc, the build
 * and a screenshot miss: invalid nesting (`div` in `p`, `button` in `button`)
 * and hydration errors, which React only reports in dev.
 *
 * Each `?ge=` recipe really runs: the `GE_AUTOPLAY_GLOBAL` global skips the
 * click on "Replay", the smoke waits for the FlowStateDriver to mark the end on
 * `<html>` and fails, naming the step, when a step does not find its target.
 * After the end it waits again, because the error of the open state comes
 * later.
 *
 * Usage, with `npm run dev` running:
 *   npm run states:smoke
 *   npm run states:smoke -- --only "Example screen"
 *   npm run states:smoke -- --base http://127.0.0.1:3100 --only /auis/styleguide --skip 40 --limit 40
 * `next dev` keeps each compiled route in memory: on a large app run in batches
 * with --skip and --limit. When the server stops answering, the smoke ends the
 * round and prints the --skip to resume from.
 *
 * Uses playwright-core with the installed Chrome (channel "chrome"), or the
 * Chromium at PLAYWRIGHT_CHROMIUM_PATH. Exits 0 clean, 1 with errors, 2 without
 * a server. Destructive `?ge=` recipes are skipped (the replay skips them too).
 * Requests outside localhost are blocked: Google Fonts hang in headless Chrome
 * and held `load` until the timeout. Known remaining noise lives in
 * scripts/states-smoke-baseline.json, one regex per reason.
 */
import { readFileSync } from "node:fs"
import { DESTRUCTIVE } from "../kit/ui/src/review/revealTrail.ts"
import { GE_ATTR, GE_AUTOPLAY_GLOBAL, geRecipeBudgetMs } from "../lib/auis/geRecipe.ts"
import { interactionScenario } from "../lib/auis-states/scenarios.ts"

const args = process.argv.slice(2)
const argOf = (flag, fallback) => {
  const index = args.indexOf(flag)
  return index !== -1 && args[index + 1] ? args[index + 1] : fallback
}
const BASE = argOf("--base", "http://127.0.0.1:3000").replace(/\/$/, "")
const ONLY = argOf("--only", "")
const SKIP = Number(argOf("--skip", "0"))
const LIMIT = Number(argOf("--limit", "0"))
// `next dev` compiles each route on its first visit: with several tabs the
// pages ran past the timeout. One tab is the default; for one area, use --only.
const CONCURRENCY = Number(argOf("--concurrency", "1"))
// Hydration reports its error right after the load: a fixed breather is
// enough, without waiting for networkidle.
const SETTLE_MS = 900
const HUNG_AFTER = 3
// Margin over the recipe's worst case: hydration and on-demand compilation.
const RECIPE_MARGIN_MS = 5000

const baseline = JSON.parse(
  readFileSync(new URL("./states-smoke-baseline.json", import.meta.url), "utf8"),
).map(({ pattern }) => new RegExp(pattern))

const isLocal = (url) => /^https?:\/\/(127\.0\.0\.1|localhost)(:|\/)/.test(url)

// A scenario param replaces the same param of the `previewPath` query, as in
// lib/auis-states/scenarios.ts. Appended at the end, the screen read the first
// value and the recipe ran on the `previewPath`'s tab.
function withQuery(path, params) {
  const [base, query = ""] = path.split("?")
  const search = new URLSearchParams(query)
  for (const [key, value] of Object.entries(params)) search.set(key, value)
  const merged = search.toString()
  return merged ? `${base}?${merged}` : base
}

async function loadChromium() {
  try {
    return (await import("playwright-core")).chromium
  } catch {
    console.error("states:smoke: playwright-core is not installed. Run `npm i -D playwright-core` and try again.")
    process.exit(2)
  }
}

async function collectTargets() {
  let response
  try {
    response = await fetch(`${BASE}/api/screen-states`)
  } catch {
    response = null
  }
  if (!response?.ok) {
    console.error(`states:smoke: ${BASE}/api/screen-states did not answer. Is the dev server running on that port?`)
    process.exit(2)
  }
  const { screens } = await response.json()
  const targets = []
  for (const screen of screens) {
    const path = screen.previewPath ?? screen.pattern
    if (path.includes("[")) continue
    for (const axis of screen.axes) {
      for (const option of axis.options) {
        if (option.value === axis.defaultValue) continue
        targets.push({
          label: `${screen.screenLabel}: ${axis.label} ${option.label}`,
          url: withQuery(path, { [axis.param]: option.value }),
        })
      }
    }
    targets.push({ label: `${screen.screenLabel}: default`, url: path })
    for (const interaction of screen.interactions ?? []) {
      if (DESTRUCTIVE.test(interaction.label) || DESTRUCTIVE.test(interaction.ge)) continue
      targets.push({
        label: `${screen.screenLabel}: ?ge= ${interaction.label}`,
        url: withQuery(path, { ...interactionScenario(screen, interaction), ge: interaction.ge }),
        ge: interaction.ge,
      })
    }
  }

  const navigation = readFileSync(new URL("../app/auis/styleguide/navigation.ts", import.meta.url), "utf8")
  const routes = new Set([...navigation.matchAll(/href:\s*"(\/auis\/styleguide[^"#]*)/g)].map((m) => m[1]))
  for (const route of routes) targets.push({ label: `styleguide ${route}`, url: route })

  const selected = ONLY ? targets.filter((t) => t.label.includes(ONLY) || t.url.includes(ONLY)) : targets
  return selected.slice(SKIP, LIMIT ? SKIP + LIMIT : undefined)
}

/**
 * Waits for the driver to mark the end of the recipe and returns its problems.
 * The timeout text is rewritten: "Timeout NNNms exceeded" would count as a hung
 * server under the HUNG_AFTER rule.
 */
async function awaitRecipe(page, recipe) {
  const budget = geRecipeBudgetMs(recipe) + RECIPE_MARGIN_MS
  try {
    await page.waitForFunction(
      (attr) => ["done", "failed", "awaiting"].includes(document.documentElement.getAttribute(attr)),
      GE_ATTR.status,
      { timeout: budget, polling: 100 },
    )
  } catch (error) {
    if (/Timeout \d+ms exceeded/.test(error.message)) {
      return [`?ge= the recipe did not finish within ${Math.round(budget / 1000)} s (the driver did not mark the end)`]
    }
    return [`?ge= ${error.message.split("\n")[0]}`]
  }
  const [status, step, reason] = await page.evaluate(
    (names) => names.map((name) => document.documentElement.getAttribute(name)),
    [GE_ATTR.status, GE_ATTR.failedStep, GE_ATTR.failReason],
  )
  if (status === "awaiting") return ["?ge= the recipe stopped at Replay: the autoplay flag did not reach the driver"]
  if (status !== "failed") return []
  return [
    reason === "destructive"
      ? `?ge= step blocked (destructive action): "${step}"`
      : `?ge= step not found: "${step}"`,
  ]
}

async function visit(page, target) {
  const problems = []
  const onConsole = (message) => {
    if (message.type() !== "error") return
    // A failed load of an external URL is the block above, not a bug.
    const source = message.location()?.url ?? ""
    if (/^Failed to load resource/.test(message.text()) && source && !isLocal(source)) return
    problems.push(message.text())
  }
  const onPageError = (error) => problems.push(`pageerror: ${error.message}`)
  page.on("console", onConsole)
  page.on("pageerror", onPageError)
  try {
    await page.goto(`${BASE}${withQuery(target.url, { chrome: "0" })}`, { waitUntil: "load", timeout: 45_000 })
    if (target.ge) problems.push(...(await awaitRecipe(page, target.ge)))
    await page.waitForTimeout(SETTLE_MS)
  } catch (error) {
    problems.push(`navigation: ${error.message.split("\n")[0]}`)
  } finally {
    page.off("console", onConsole)
    page.off("pageerror", onPageError)
  }
  return problems.filter((text) => !baseline.some((re) => re.test(text)))
}

async function main() {
  const targets = await collectTargets()
  const range = SKIP || LIMIT ? ` (from #${SKIP + 1})` : ""
  console.log(`states:smoke: ${targets.length} URL(s) on ${BASE}${range}`)
  const chromium = await loadChromium()
  const executablePath = process.env.PLAYWRIGHT_CHROMIUM_PATH
  const browser = await chromium.launch(
    executablePath ? { executablePath, headless: true } : { channel: "chrome", headless: true },
  )
  const failures = []
  let serverDownAt = null
  let timeoutRun = []
  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
    await context.route((url) => !isLocal(url.href), (route) => route.abort())
    await context.addInitScript((name) => {
      window[name] = true
    }, GE_AUTOPLAY_GLOBAL)
    const queue = targets.map((target, index) => ({ ...target, index }))
    let done = 0
    await Promise.all(
      Array.from({ length: Math.max(1, CONCURRENCY) }, async () => {
        let page = await context.newPage()
        while (queue.length) {
          const target = queue.shift()
          const problems = await visit(page, target)
          done += 1
          // Server gone: every following URL would fail for the same reason. A
          // hung `next dev` keeps the port open and answers with timeouts:
          // three in a row count as down, from the first of them.
          const timedOut = problems.some((text) => /Timeout \d+ms exceeded/.test(text))
          timeoutRun = timedOut ? [...timeoutRun, target.index] : []
          const refused = problems.some((text) => /ERR_CONNECTION_(REFUSED|RESET)/.test(text))
          if (refused || timeoutRun.length >= HUNG_AFTER) {
            const firstLost = refused ? target.index : timeoutRun[0]
            serverDownAt = Math.min(serverDownAt ?? Infinity, firstLost)
            queue.length = 0
            break
          }
          // A tab the system killed no longer navigates; the next URL opens another.
          if (problems.some((text) => text.includes("Page crashed"))) {
            await page.close().catch(() => {})
            page = await context.newPage()
          }
          if (problems.length) {
            failures.push({ target, problems })
            console.log(`✖ ${target.label}\n    ${target.url}`)
          }
          if (done % 50 === 0) console.log(`  … ${done}/${targets.length}`)
        }
        await page.close()
      }),
    )
  } finally {
    await browser.close()
  }

  if (serverDownAt !== null) {
    for (let i = failures.length - 1; i >= 0; i--) {
      if (failures[i].target.index >= serverDownAt) failures.splice(i, 1)
    }
    console.error(
      `\nstates:smoke: the server stopped answering on ${BASE} at URL ${SKIP + serverDownAt + 1}. ` +
        `Start the dev server again and resume with --skip ${SKIP + serverDownAt}.`,
    )
    process.exitCode = 2
  }
  if (!failures.length) {
    if (serverDownAt === null) console.log(`states:smoke: ${targets.length} URL(s) with no console error and no lost step.`)
    return
  }
  console.log(`\nstates:smoke: ${failures.length} of ${targets.length} URL(s) with errors:\n`)
  for (const { target, problems } of failures) {
    console.log(`• ${target.label}: ${target.url}`)
    // The failed step comes before the console errors, which the cut at three would hide.
    const ordered = [...new Set(problems)].sort((a, b) => b.startsWith("?ge=") - a.startsWith("?ge="))
    for (const text of ordered.slice(0, 3)) console.log(`    ${text.replace(/\s+/g, " ").slice(0, 220)}`)
  }
  process.exitCode = serverDownAt === null ? 1 : 2
}

main().catch((error) => {
  console.error(error?.message ?? error)
  process.exit(1)
})
