// One URL per registered state of a screen. The default comes out with no
// query, except the one the `previewPath` carries: without it the screen does
// not mount (a role the page requires, a tab), so it goes with every URL. Each
// option other than the default adds that axis's param. Each interaction adds
// its params and its `ge`. Used by `states:list`, `states:smoke`, State Mode's
// interaction menu and the `auis-deslop` skill, so all of them open the same
// addresses.

import type { ScreenStateInteraction, ScreenStatesEntry } from "./types"

export type ScreenScenario = {
  url: string
  title: string
  note?: string
  /** The `?ge=` recipe, present only on interactions. */
  ge?: string
}

function withQuery(path: string, params: Record<string, string>): string {
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) search.set(key, value)
  const query = search.toString()
  return query ? `${path}?${query}` : path
}

/** The `previewPath` query: what the screen needs in the URL to mount. */
function previewParams(entry: ScreenStatesEntry): Record<string, string> {
  const query = entry.previewPath?.split("#")[0]?.split("?")[1]
  if (!query) return {}
  return Object.fromEntries(new URLSearchParams(query))
}

/**
 * The scenario an interaction is validated in: the `previewPath` query and its
 * own `params`. An axis outside that list is at its default.
 */
export function interactionScenario(
  entry: ScreenStatesEntry,
  interaction: ScreenStateInteraction,
): Record<string, string> {
  return { ...previewParams(entry), ...interaction.params }
}

/**
 * The screen's concrete base. `pathname`, when it has no brackets, is the
 * requested route (a real id of a dynamic route included). Without it, the
 * `previewPath` applies.
 */
function concreteBase(entry: ScreenStatesEntry, pathname?: string): string | null {
  const requested = pathname?.split("?")[0]?.split("#")[0]
  if (requested && !requested.includes("[")) return requested
  const preview = (entry.previewPath ?? entry.pattern).split("?")[0]
  if (preview.includes("[")) return null
  return preview
}

export function screenScenarios(entry: ScreenStatesEntry, pathname?: string): ScreenScenario[] {
  const base = concreteBase(entry, pathname)
  if (!base) return []
  const required = previewParams(entry)

  const defaults = entry.axes
    .map((axis) => {
      const option = axis.options.find((item) => item.value === axis.defaultValue)
      return `${axis.label}: ${option?.label ?? axis.defaultValue}`
    })
    .join("; ")

  const scenarios: ScreenScenario[] = [
    {
      url: withQuery(base, required),
      title: "Default",
      note: defaults || undefined,
    },
  ]

  for (const axis of entry.axes) {
    for (const option of axis.options) {
      if (option.value === axis.defaultValue) continue
      scenarios.push({
        url: withQuery(base, { ...required, [axis.param]: option.value }),
        title: `${axis.label}: ${option.label}`,
        note: option.description?.trim() || undefined,
      })
    }
  }

  for (const interaction of entry.interactions ?? []) {
    scenarios.push({
      url: withQuery(base, { ...interactionScenario(entry, interaction), ge: interaction.ge }),
      title: `Interaction: ${interaction.label}`,
      ge: interaction.ge,
    })
  }

  return scenarios
}
