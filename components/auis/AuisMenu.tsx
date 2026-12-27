"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  AuDropdownMenu,
  type AuDropdownItem,
} from "@/components/ui/AuDropdownMenu";
import { Icon } from "@/components/ui/Icon";
import {
  Popover,
  PopoverAnchor,
  PopoverContent,
} from "@/components/ui/popover";
import { OVERLAY_DATA_ATTR, REVIEW_Z } from "@auis/ui/review/constants";
import { useReviewStore } from "@auis/ui/review/store";
import { useStopDismiss } from "@auis/ui/review/useStopDismiss";
import { useEditStore } from "@/lib/auis-edit/store";
import { useStatesStore } from "@/lib/auis-states/store";
import {
  useAgentSettingsStore,
  agentSettingsOf,
} from "@auis/ui/review/agentSettingsStore";
import { REVIEW_AGENTS } from "@auis/core/agents";
import { useChromeDismissStore } from "@auis/ui/chromeDismiss";
import { AgentsPanel } from "./AgentsPanel";

/** Names the trigger and the menu on the three bars. */
export const AUIS_MENU_LABEL = "Auis shortcuts";

/**
 * The Auis menu: navigation shortcuts, the three modes (Review / Edit /
 * States), the Agents panel (on, ceiling and model per agent, which is what the
 * mention trigger obeys) and "Hide until refresh". It lives inside the floating
 * bars, as the last item before Close: the Review bar draws it from these items
 * (`AuisReview`), and the Edit and State bars mount `AuisMenu` below.
 */
export function useAuisMenu() {
  const router = useRouter();
  const dismiss = useChromeDismissStore((s) => s.dismiss);
  const [agentsOpen, setAgentsOpen] = React.useState(false);
  const reviewActive = useReviewStore((s) => s.active);
  const toggleReview = useReviewStore((s) => s.toggleActive);
  const sessionRole = useReviewStore((s) => s.sessionRole);
  const editActive = useEditStore((s) => s.active);
  const toggleEdit = useEditStore((s) => s.toggleActive);
  const statesActive = useStatesStore((s) => s.active);
  const toggleStates = useStatesStore((s) => s.toggleActive);
  const requestStatesExit = useStatesStore((s) => s.requestExit);
  const agentSettings = useAgentSettingsStore((s) => s.settings);
  // Agents obey only the admin — the panel does not even show for a reviewer
  // (and the server refuses the PUT anyway). The session and the agents'
  // settings are read once, by `AuisReview`, which is always mounted.
  const isAdmin = sessionRole === "admin";

  // A press anywhere outside the Agents panel closes it. Radix already does
  // that, except for a press it never hears: the Review bar and the menu's
  // trigger stop `pointerdown`. This listener runs in the capture phase, before
  // any stop.
  React.useEffect(() => {
    if (!agentsOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      if (target.closest("[data-radix-popper-content-wrapper]")) return;
      setAgentsOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown, true);
    return () => document.removeEventListener("pointerdown", onPointerDown, true);
  }, [agentsOpen]);

  const go = (href: string) => router.push(href);

  // The agents live in a panel of their own (switch + disclosure). The menu
  // item only opens it.
  const enabledCount = REVIEW_AGENTS.filter(
    (a) => agentSettingsOf(agentSettings, a.id).enabled,
  ).length;
  const agentItems: AuDropdownItem[] = !isAdmin
    ? []
    : [
        { id: "sep-agents", separator: true },
        {
          id: "agents",
          label: `Agents · ${enabledCount} on`,
          icon: "agent",
          // The menu returns focus to its trigger as it closes; opening the
          // panel in the same tick would count that focus as "outside" and
          // close the panel at once.
          onSelect: () => window.setTimeout(() => setAgentsOpen(true), 0),
        },
      ];

  const items: AuDropdownItem[] = [
    { id: "label-nav", isLabel: true, label: "Auis" },
    {
      id: "hub",
      label: "Hub",
      icon: "dashboard",
      onSelect: () => go("/auis"),
    },
    {
      id: "styleguide",
      label: "Styleguide",
      icon: "palette",
      onSelect: () => go("/auis/styleguide"),
    },
    {
      id: "ux-flows",
      label: "UX Flows",
      icon: "account_tree",
      onSelect: () => go("/auis/ux-flow"),
    },
    {
      id: "states-matrix",
      label: "State matrix",
      icon: "grid_view",
      onSelect: () => go("/auis/states"),
    },
    {
      id: "review-bridge",
      label: "Review Bridge",
      icon: "inbox",
      onSelect: () => go("/auis/review-bridge"),
    },
    {
      id: "projects",
      label: "Import from Figma",
      icon: "folder_open",
      onSelect: () => go("/auis/projects"),
    },
    { id: "sep-modes", separator: true },
    { id: "label-modes", isLabel: true, label: "Modes" },
    {
      id: "review",
      label: reviewActive ? "Exit Review Mode" : "Enter Review Mode",
      icon: reviewActive ? "rate_review" : "comment",
      checked: reviewActive,
      onSelect: () => toggleReview(),
    },
    {
      id: "edit",
      label: editActive ? "Exit Edit Mode" : "Enter Edit Mode",
      icon: editActive ? "edit_off" : "edit",
      checked: editActive,
      onSelect: () => toggleEdit(),
    },
    {
      id: "states",
      label: statesActive ? "Exit State Mode" : "Enter State Mode",
      icon: "instant_mix",
      checked: statesActive,
      onSelect: () => toggleStates(),
    },
    ...agentItems,
    { id: "sep-hide", separator: true },
    {
      id: "hide",
      label: "Hide until refresh",
      icon: "close",
      // Hides the collapsed item until the next page load. With a mode on, it
      // leaves the mode first: without its bar the mode would stay active with
      // no control on screen. The shortcuts (⌘⇧Y, ⌘⇧E, ⌘⇧S) still open the bars.
      onSelect: () => {
        if (reviewActive) toggleReview();
        if (editActive) toggleEdit();
        if (statesActive) requestStatesExit();
        dismiss();
      },
    },
  ];

  return { items, agentsOpen, setAgentsOpen };
}

/**
 * The Agents panel, opened from the menu and anchored on its trigger. It sits
 * above the Review canvas and the bars, and carries the chrome's marker so a
 * click on it is never read as a click on the product.
 */
export function AuisAgentsPopover() {
  return (
    <PopoverContent
      {...{ [OVERLAY_DATA_ATTR]: "" }}
      side="top"
      align="end"
      sideOffset={10}
      className="w-auto overflow-hidden rounded-lg border border-(--border-subtle) bg-(--bg-raised) p-0 shadow-lg"
      // Radix copies the content's z-index to its positioned wrapper.
      style={{ zIndex: REVIEW_Z.popover }}
      // The menu, as it finishes closing (~150ms), forces focus back to its
      // trigger — and that arrived after the panel opened and closed it at
      // once. The panel closes on outside click and Esc; focus leaving does
      // not count.
      onFocusOutside={(event) => event.preventDefault()}
    >
      <AgentsPanel />
    </PopoverContent>
  );
}

/**
 * The menu as an item of the Edit and State bars, between the bar's own tools
 * and Close. The Review bar belongs to `@auis/ui` and draws the same menu from
 * the items `useAuisMenu` returns.
 */
export function AuisMenu() {
  const { items, agentsOpen, setAgentsOpen } = useAuisMenu();
  const [open, setOpen] = React.useState(false);
  // The trigger stops the native `pointerdown`, like the Review bar: a press on
  // the trigger with the menu open never reaches Radix's "outside" listener,
  // and the `onClick` below toggles the menu.
  const stopDismiss = useStopDismiss<HTMLSpanElement>();
  const anchorRef = React.useRef<HTMLSpanElement | null>(null);
  const setAnchor = React.useCallback(
    (node: HTMLSpanElement | null) => {
      anchorRef.current = node;
      stopDismiss(node);
    },
    [stopDismiss],
  );

  return (
    <Popover open={agentsOpen} onOpenChange={setAgentsOpen}>
      <PopoverAnchor asChild>
        <span ref={setAnchor} className="inline-flex shrink-0">
          <AuDropdownMenu
            align="end"
            side="top"
            sideOffset={10}
            aria-label={AUIS_MENU_LABEL}
            open={open}
            onOpenChange={setOpen}
            trigger={
              <button
                type="button"
                onClick={() => setOpen((value) => !value)}
                aria-label={AUIS_MENU_LABEL}
                title={AUIS_MENU_LABEL}
                className={[
                  "h-8 w-8 inline-flex items-center justify-center rounded-full transition-colors",
                  open
                    ? "bg-(--bg-hover) text-(--fg-primary)"
                    : "text-(--fg-secondary) hover:bg-(--bg-hover) hover:text-(--fg-primary)",
                ].join(" ")}
              >
                <Icon name="tune" size={16} />
              </button>
            }
            items={items}
          />
        </span>
      </PopoverAnchor>
      <AuisAgentsPopover />
    </Popover>
  );
}
