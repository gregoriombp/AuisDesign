"use client"

import * as React from "react"
import { ReviewChrome } from "@auis/ui/ReviewChrome"
import type {
  ReviewModeLink,
  ReviewToolbarMenu,
} from "@auis/ui/review/ReviewToolbar"
import { useAgentSettingsStore } from "@auis/ui/review/agentSettingsStore"
import { useReviewStore } from "@auis/ui/review/store"
import { Popover, PopoverAnchor } from "@/components/ui/popover"
import { useEditStore } from "@/lib/auis-edit/store"
import { useStatesStore } from "@/lib/auis-states/store"
import {
  AUIS_MENU_LABEL,
  AuisAgentsPopover,
  useAuisMenu,
} from "./AuisMenu"

// The review chrome comes from @auis/ui; what is Auis-specific is the switch to
// the other two modes on the toolbar's left edge — the same three ModeFamilySwitch
// offers on the Edit and State toolbars — and the Auis menu before Close.
const MODES: ReviewModeLink[] = [
  { id: "review", icon: "rate_review", label: "Review Mode", active: true },
  {
    id: "edit",
    icon: "edit",
    label: "Edit Mode",
    onActivate: () => useEditStore.getState().toggleActive(),
  },
  {
    id: "states",
    icon: "instant_mix",
    label: "State Mode",
    onActivate: () => useStatesStore.getState().toggleActive(),
  },
]

/**
 * The single floating Auis item: collapsed it is the Auis symbol (a click opens
 * Review Mode), open it is the Review bar. While Edit or State Mode is on their
 * own bar takes its place, at the same position. `hideAtRest` takes the
 * collapsed item off the screen (`NEXT_PUBLIC_AUIS_DOT_DISABLED`, read in the
 * layout); the shortcuts still open the bars.
 */
export function AuisReview({ hideAtRest = false }: { hideAtRest?: boolean }) {
  const reviewActive = useReviewStore((s) => s.active)
  const editActive = useEditStore((s) => s.active)
  const statesActive = useStatesStore((s) => s.active)
  const hydrateSession = useReviewStore((s) => s.hydrateSession)
  const hydrateAgents = useAgentSettingsStore((s) => s.hydrate)
  const { items, agentsOpen, setAgentsOpen } = useAuisMenu()

  // What the menu needs to know who may command the agents and which are on.
  // Read here, once per page load: this component is always mounted, while the
  // menus of the Edit and State bars come and go with their modes.
  React.useEffect(() => {
    void hydrateAgents()
    void hydrateSession()
  }, [hydrateAgents, hydrateSession])

  // Leaving Review (the X, the shortcut, another mode) closes the Agents panel
  // for good: it must not come back by itself the next time Review opens.
  React.useEffect(
    () =>
      useReviewStore.subscribe((state) => {
        if (!state.active) setAgentsOpen(false)
      }),
    [setAgentsOpen],
  )

  const menu: ReviewToolbarMenu = {
    label: AUIS_MENU_LABEL,
    items,
    // The Agents panel opens from the menu and hangs on its trigger.
    anchor: (trigger) => <PopoverAnchor asChild>{trigger}</PopoverAnchor>,
  }

  return (
    // The panel only makes sense with the bar it hangs on: leaving Review
    // closes it.
    <Popover open={agentsOpen && reviewActive} onOpenChange={setAgentsOpen}>
      <ReviewChrome
        modes={MODES}
        menu={menu}
        hideAtRest={hideAtRest || editActive || statesActive}
      />
      <AuisAgentsPopover />
    </Popover>
  )
}
