#!/usr/bin/env node
/**
 * Lists the State Mode URLs of a route, so an agent can visit each one without
 * opening lib/auis-states/registry.ts.
 *
 *   npm run states:list -- /auis/states/example
 *   npm run states:list -- /orders/ord-01 /settings/password
 *
 * Exits 0 with the list, or with a note when the route is not registered. Exits
 * 2 without a route or with an unknown flag. Needs no dev server.
 */
import { DESTRUCTIVE } from "../kit/ui/src/review/revealTrail.ts"
import { matchScreenStates } from "../lib/auis-states/registry.ts"
import { screenScenarios } from "../lib/auis-states/scenarios.ts"

const USAGE = "usage: npm run states:list -- <route>"

function normalize(input) {
  let path = input.trim()
  if (/^https?:\/\//.test(path)) {
    try {
      path = new URL(path).pathname
    } catch {
      // Carry on with the raw text; the route will not match and the note covers it.
    }
  }
  path = path.split("?")[0].split("#")[0]
  if (!path.startsWith("/")) path = `/${path}`
  if (path.length > 1 && path.endsWith("/")) path = path.slice(0, -1)
  return path
}

function blocked(scenario) {
  if (!scenario.ge) return false
  return DESTRUCTIVE.test(scenario.title) || DESTRUCTIVE.test(scenario.ge)
}

function printScreen(entry, pathname) {
  const scenarios = screenScenarios(entry, pathname)
  if (scenarios.length === 0) {
    console.log(`${entry.screenLabel} has no concrete URL in State Mode. Visit ${pathname} only.`)
    return
  }
  const noun = scenarios.length === 1 ? "URL" : "URLs"
  console.log(`${entry.screenLabel}: ${scenarios.length} ${noun}. Visit each one at 1440×900.`)
  console.log("")
  for (const scenario of scenarios) {
    const caution = blocked(scenario)
      ? "The replay refuses this action. Open the URL and read the screen without finishing it."
      : ""
    const detail = [scenario.note, caution].filter(Boolean).join(". ")
    console.log(scenario.url)
    console.log(detail ? `  ${scenario.title}. ${detail}` : `  ${scenario.title}`)
  }
}

function main() {
  const args = process.argv.slice(2).filter((arg) => arg !== "--")
  if (args.length === 0 || args.some((arg) => arg.startsWith("-"))) {
    console.error(USAGE)
    process.exit(2)
  }

  const routes = args.map(normalize)
  if (routes.some((route) => route === "/")) {
    console.error("Pass the screen's route. Example: npm run states:list -- /auis/states/example")
    process.exit(2)
  }

  routes.forEach((route, index) => {
    if (index > 0) console.log("")
    const entry = matchScreenStates(route)
    if (!entry) {
      console.log(`${route} is not registered in State Mode. Visit ${route} only.`)
      return
    }
    printScreen(entry, route)
  })
}

main()
