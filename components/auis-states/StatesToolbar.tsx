"use client"

import * as React from "react"
import { usePathname, useRouter } from "next/navigation"
import { FloatingFrame } from "@auis/ui/floating/FloatingFrame"
import { useLiveLocation } from "@auis/ui/liveLocation"
import { Icon } from "@/components/ui/Icon"
import { AuSegmented } from "@/components/ui/AuSegmented"
import {
  AuDropdownMenu,
  type AuDropdownItem,
} from "@/components/ui/AuDropdownMenu"
import { AuSpinner } from "@/components/ui/AuSpinner"
import { AUIS_BAR_SURFACE, AuisBarHandle } from "@/components/auis/AuisBar"
import { AuisMenu } from "@/components/auis/AuisMenu"
import { ModeFamilySwitch } from "@/components/auis/ModeFamilySwitch"
import { OPEN_LAYER_SELECTOR, closeGeLeftovers } from "@/lib/auis/geLeftovers"
import { useApplePlatform } from "@/lib/auis/useApplePlatform"
import { matchScreenStates } from "@/lib/auis-states/registry"
import { interactionScenario } from "@/lib/auis-states/scenarios"
import type {
  ScreenStateAxis,
  ScreenStateInteraction,
} from "@/lib/auis-states/types"
import { useStatesStore } from "@/lib/auis-states/store"
import { STATES_OVERLAY_DATA_ATTR, STATES_Z } from "./constants"

// Sibling of ReviewToolbar/EditToolbar — SAME pill (rounded-full, translucent
// surface with blur, px-1.5 py-1.5), SAME dividers, SAME frame and position
// (`FloatingFrame`), and the Auis menu before the X. Shows the state axes of
// the current screen (registry) and writes the query params; the URL is the
// only source of truth — no selected scenario in a store.

// Side gap to the window's edge: a bar with many axes stops short of it.
const BAR_GUTTER = 16

// Params of other Auis mechanisms that do not survive a scenario change: the
// click recipe (?ge=) and the comment permalink.
const DROP_ON_APPLY = ["ge", "reviewCommentId"]

export function StatesToolbar() {
  const pathname = usePathname()
  // The axes are read from the LIVE address, not the router snapshot: screens
  // that mirror their step with `replaceState` (a wizard) change address
  // without navigating, and the toolbar would announce the step of the last
  // navigation. Writing still goes through the router: picking a scenario is
  // exactly what should remount the screen.
  const liveLocation = useLiveLocation()
  const searchParams = React.useMemo(
    () => new URLSearchParams(liveLocation.split("?")[1] ?? ""),
    [liveLocation],
  )
  const router = useRouter()
  const requestExit = useStatesStore((s) => s.requestExit)

  const entry = React.useMemo(() => matchScreenStates(pathname), [pathname])

  // Optimistic value per axis while router.replace has not reached the
  // address yet (becomes the AuSegmented `pendingValue` / the menu's spinner).
  // Cleared when the URL changes, with a safety timeout so it never gets stuck.
  const [pending, setPending] = React.useState<Record<string, string>>({})
  React.useEffect(() => {
    setPending({})
  }, [searchParams])
  React.useEffect(() => {
    if (Object.keys(pending).length === 0) return
    const t = setTimeout(() => setPending({}), 2500)
    return () => clearTimeout(t)
  }, [pending])

  const currentOf = React.useCallback(
    (axis: ScreenStateAxis) => {
      const raw = searchParams.get(axis.param)
      // A value outside the options (hand-edited URL) = default, like the
      // screens' own parsers.
      return raw != null && axis.options.some((o) => o.value === raw)
        ? raw
        : axis.defaultValue
    },
    [searchParams],
  )

  const applyAxis = React.useCallback(
    (axis: ScreenStateAxis, value: string) => {
      if (value === currentOf(axis)) return
      const params = new URLSearchParams(searchParams.toString())
      if (value === axis.defaultValue) params.delete(axis.param)
      else params.set(axis.param, value)
      for (const p of DROP_ON_APPLY) params.delete(p)
      setPending((prev) => ({ ...prev, [axis.param]: value }))
      const qs = params.toString()
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false })
    },
    [currentOf, pathname, router, searchParams],
  )

  // Fires (or clears) an interaction: writes ?ge= and the FlowStateDriver
  // replays the clicks on the live screen. The same navigation takes the screen
  // to the scenario `states:smoke` validates the recipe in: its `params` and
  // the `previewPath` query, with the other axes at their default. With an
  // axis on another value the target might not exist, and the interaction
  // would not finish. Before navigating, it closes what the previous
  // interaction left open. Clearing removes only the ?ge=.
  const applyInteraction = React.useCallback(
    async (interaction: ScreenStateInteraction | null) => {
      await closeGeLeftovers()
      // Address read after the close: a modal may clear a param as it closes.
      const params = new URLSearchParams(window.location.search)
      if (interaction == null || !entry) params.delete("ge")
      else {
        const scenario = interactionScenario(entry, interaction)
        for (const axis of entry.axes) {
          const value = scenario[axis.param]
          if (value == null || value === axis.defaultValue) params.delete(axis.param)
          else params.set(axis.param, value)
        }
        // A `previewPath` query outside the axes (a role, an id) goes in only
        // when missing, so the record the person opened is not swapped.
        for (const [param, value] of Object.entries(scenario)) {
          const isAxis = entry.axes.some((axis) => axis.param === param)
          if (!isAxis && !params.has(param)) params.set(param, value)
        }
        params.set("ge", interaction.ge)
      }
      params.delete("reviewCommentId")
      const qs = params.toString()
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false })
    },
    [entry, pathname, router],
  )

  // The active interaction is the current ?ge= whose scenario is still in the URL.
  const activeInteraction = React.useMemo(() => {
    const ge = searchParams.get("ge")
    if (!entry || !ge) return null
    return (
      entry.interactions?.find(
        (interaction) =>
          interaction.ge === ge &&
          Object.entries(interaction.params ?? {}).every(([param, value]) => {
            const axis = entry.axes.find((candidate) => candidate.param === param)
            return (axis ? currentOf(axis) : searchParams.get(param)) === value
          }),
      ) ?? null
    )
  }, [currentOf, entry, searchParams])

  // Escape leaves the mode — but only with a "clean" screen: if an overlay is
  // open (Radix dropdown/popover, AuModal or AuSheet of the scenario), Escape
  // belongs to it. Detected through the markers those layers already carry.
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return
      const openLayer = document.querySelector(OPEN_LAYER_SELECTOR)
      if (openLayer) return
      requestExit()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [requestExit])

  // ⌘⇧→ and ⌘⇧← (Ctrl outside macOS) walk the screen's interactions in menu
  // order, and wrap around after the last one. The listener runs in capture:
  // the shortcut works with the focus in a field of the modal the interaction
  // opened.
  React.useEffect(() => {
    const queue = entry?.interactions
    if (!queue || queue.length === 0) return
    const onKey = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || !e.shiftKey || e.altKey) return
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return
      e.preventDefault()
      const step = e.key === "ArrowRight" ? 1 : -1
      const at = activeInteraction ? queue.indexOf(activeInteraction) : -1
      const index = at === -1 && step === -1 ? queue.length - 1 : (at + step + queue.length) % queue.length
      if (queue[index] !== activeInteraction) void applyInteraction(queue[index])
    }
    window.addEventListener("keydown", onKey, true)
    return () => window.removeEventListener("keydown", onKey, true)
  }, [activeInteraction, applyInteraction, entry])

  return (
    <FloatingFrame
      {...{ [STATES_OVERLAY_DATA_ATTR]: "toolbar" }}
      gutter={BAR_GUTTER}
      style={{ zIndex: STATES_Z.toolbar }}
    >
      <div
        className={`pointer-events-auto max-w-full rounded-full px-1.5 py-1.5 flex items-center gap-1 ${AUIS_BAR_SURFACE}`}
      >
        <AuisBarHandle />
        {/* Mode switch (Review ↔ Edit ↔ States) — same category as the siblings. */}
        <div className="shrink-0">
          <ModeFamilySwitch current="states" />
        </div>

        <span className="h-5 w-px shrink-0 bg-(--border-subtle)" />

        {/* A screen with many axes (plus interactions) outgrows the window:
            the middle scrolls, and the mode switch and the exit button stay
            within reach. */}
        <div className="flex min-w-0 items-center gap-1 overflow-x-auto">
          {entry ? (
            <>
              <span className="px-2 body-xs font-semibold text-(--fg-primary) whitespace-nowrap">
                {entry.screenLabel}
              </span>
              {entry.axes.map((axis) => (
                <AxisControl
                  key={axis.param}
                  axis={axis}
                  current={currentOf(axis)}
                  pending={pending[axis.param] ?? null}
                  // With 3+ axes the pill overflows — every axis becomes a menu.
                  forceMenu={entry.axes.length >= 3}
                  onApply={(value) => applyAxis(axis, value)}
                />
              ))}
              {entry.interactions && entry.interactions.length > 0 && (
                <InteractionsControl
                  interactions={entry.interactions}
                  active={activeInteraction}
                  onApply={(interaction) => void applyInteraction(interaction)}
                />
              )}
            </>
          ) : (
            <span className="px-2 body-xs text-(--fg-tertiary) whitespace-nowrap">
              This screen has no registered states yet
            </span>
          )}
        </div>

        <AuisMenu />

        <span className="h-5 w-px shrink-0 bg-(--border-subtle)" />

        <button
          type="button"
          onClick={() => requestExit()}
          aria-label="Exit State Mode"
          title="Exit (⌘⇧S)"
          className="h-8 w-8 shrink-0 inline-flex items-center justify-center rounded-full text-(--fg-secondary) hover:bg-(--bg-hover) hover:text-(--fg-primary)"
        >
          <Icon name="close" size={16} />
        </button>
      </div>
    </FloatingFrame>
  )
}

/**
 * One axis of the registry. Up to 4 options becomes an AuSegmented (one-click
 * toggle); above that — or when the route has 3+ axes — an AuDropdownMenu with
 * the current scenario on the trigger, otherwise the pill does not fit.
 */
function AxisControl({
  axis,
  current,
  pending,
  forceMenu,
  onApply,
}: {
  axis: ScreenStateAxis
  current: string
  pending: string | null
  forceMenu: boolean
  onApply: (value: string) => void
}) {
  const asMenu = forceMenu || axis.options.length > 4

  if (!asMenu) {
    return (
      <span className="inline-flex shrink-0 items-center gap-1.5 pl-1">
        <span className="body-xs text-(--fg-tertiary) whitespace-nowrap">
          {axis.label}
        </span>
        <AuSegmented
          size="sm"
          ariaLabel={`${axis.label} of the screen`}
          options={axis.options.map((o) => ({ value: o.value, label: o.label }))}
          value={current}
          pendingValue={pending}
          onChange={onApply}
        />
      </span>
    )
  }

  const litValue = pending ?? current
  const currentLabel =
    axis.options.find((o) => o.value === litValue)?.label ?? litValue
  const items: AuDropdownItem[] = [
    { id: `${axis.param}-label`, isLabel: true, label: axis.label },
    ...axis.options.map(
      (o): AuDropdownItem => ({
        id: o.value,
        label: o.description ? (
          <span title={o.description}>{o.label}</span>
        ) : (
          o.label
        ),
        checked: o.value === current,
        onSelect: () => onApply(o.value),
      }),
    ),
  ]

  return (
    <AuDropdownMenu
      side="top"
      align="center"
      sideOffset={8}
      aria-label={`${axis.label} of the screen`}
      items={items}
      trigger={
        <button
          type="button"
          className="h-8 shrink-0 inline-flex items-center gap-1.5 pl-2.5 pr-2 rounded-full text-(--fg-secondary) hover:bg-(--bg-hover) hover:text-(--fg-primary) transition-colors"
        >
          <span className="body-xs text-(--fg-tertiary) whitespace-nowrap">
            {axis.label}
          </span>
          <span className="body-xs font-medium whitespace-nowrap">
            {currentLabel}
          </span>
          {pending ? (
            <AuSpinner size="sm" aria-hidden="true" />
          ) : (
            <Icon name="keyboard_arrow_up" size={14} />
          )}
        </button>
      }
    />
  )
}

/**
 * States reachable through an interaction (open modal, open menu…): writes
 * ?ge=, with the scenario the recipe needs, and the FlowStateDriver replays the
 * clicks. Clicking the active interaction clears the ?ge= (toggle) and keeps
 * the axes. Items are identified by label: two identical recipes can need
 * different scenarios. With more than one interaction, the menu's footer shows
 * the shortcut that walks the list.
 */
function InteractionsControl({
  interactions,
  active,
  onApply,
}: {
  interactions: ScreenStateInteraction[]
  active: ScreenStateInteraction | null
  onApply: (interaction: ScreenStateInteraction | null) => void
}) {
  const modifier = useApplePlatform() ? "⌘" : "Ctrl+"

  const items: AuDropdownItem[] = [
    { id: "interactions-label", isLabel: true, label: "Interactions" },
    ...interactions.map(
      (i): AuDropdownItem => ({
        id: i.label,
        label: i.label,
        checked: i === active,
        onSelect: () => onApply(i === active ? null : i),
      }),
    ),
    ...(interactions.length > 1
      ? [
          { id: "interactions-shortcut-separator", separator: true as const },
          {
            id: "interactions-shortcut",
            isLabel: true as const,
            label: (
              <span className="flex items-center justify-between gap-4">
                <span>Next and previous</span>
                <span className="inline-flex items-center gap-2 tabular-nums">
                  <kbd aria-label={`${modifier} Shift Right arrow`}>{modifier}⇧→</kbd>
                  <kbd aria-label={`${modifier} Shift Left arrow`}>{modifier}⇧←</kbd>
                </span>
              </span>
            ),
          },
        ]
      : []),
  ]

  return (
    <AuDropdownMenu
      side="top"
      align="center"
      sideOffset={8}
      aria-label="Screen interactions"
      items={items}
      trigger={
        <button
          type="button"
          className="h-8 shrink-0 inline-flex items-center gap-1.5 pl-2.5 pr-2 rounded-full text-(--fg-secondary) hover:bg-(--bg-hover) hover:text-(--fg-primary) transition-colors"
        >
          <Icon name="play_arrow" size={14} />
          <span className="body-xs text-(--fg-tertiary) whitespace-nowrap">
            Interaction
          </span>
          {/* The interaction label is a menu description — in the pill, truncated. */}
          <span className="max-w-60 truncate body-xs font-medium" title={active?.label}>
            {active ? active.label : "—"}
          </span>
          <Icon name="keyboard_arrow_up" size={14} />
        </button>
      }
    />
  )
}
