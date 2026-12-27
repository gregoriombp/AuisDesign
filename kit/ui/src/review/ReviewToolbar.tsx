"use client"

import * as React from "react"
import { Icon } from "../primitives/Icon"
import { DropdownMenu, type DropdownItem } from "../primitives/DropdownMenu"
import { useReviewStore } from "./store"
import { useCommentsForUrl, useCurrentUrl } from "./hooks"
import { useStopDismiss } from "./useStopDismiss"
import { OVERLAY_DATA_ATTR, REVIEW_Z } from "./constants"
import { ReviewAvatar } from "./ReviewAvatar"
import { useChromeHidden } from "../router"
import { useChromeDismissStore } from "../chromeDismiss"
import { AuisMark } from "../floating/AuisMark"
import {
  FLOATING_SURFACE,
  FloatingFrame,
  FloatingHandle,
} from "../floating/FloatingFrame"
import type { ReviewMode } from "@auis/core/types"

// Mirrors the motion tokens in globals.css (--auis-dur-slow + --auis-ease-out) so the bar
// widens/shrinks in the same idiom as the rest of the DS.
const EXPAND_EASE = "cubic-bezier(0.22, 0.61, 0.36, 1)"
const EXPAND_MS = 300

/**
 * Another mode the host offers next to Review (Auis has Edit and States). The
 * toolbar draws them as a switch on its left edge; a host with only Review
 * passes none and the switch is not drawn.
 */
export type ReviewModeLink = {
  id: string
  icon: string
  label: string
  /** The mode this toolbar belongs to — drawn pressed, not clickable. */
  active?: boolean
  onActivate?: () => void
}

/**
 * The host's own menu (Auis: its shortcuts, the modes, the agents), drawn as
 * the bar's last item before Close. The host gives the commands as data and the
 * toolbar draws the trigger, so the item looks like the rest of the bar.
 */
export type ReviewToolbarMenu = {
  /** Names the trigger and the menu. */
  label: string
  items: DropdownItem[]
  /**
   * Wraps the trigger, for a host that anchors a panel of its own on it (Auis
   * opens the Agents panel there). It must pass its props on to the trigger.
   */
  anchor?: (trigger: React.ReactElement) => React.ReactElement
}

function ToolbarMenu({ menu }: { menu: ReviewToolbarMenu }) {
  // Opened on CLICK, like the account menu: the toolbar stops `pointerdown`.
  const [open, setOpen] = React.useState(false)
  const triggerRef = React.useRef<HTMLButtonElement>(null)

  // The toolbar stops `pointerdown`, so a click on another of its buttons never
  // reaches Radix's "outside" listener and the menu would stay open. This one
  // runs in the capture phase, before any stop, and closes the menu on every
  // press outside the trigger and the floating layers.
  React.useEffect(() => {
    if (!open) return
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target
      if (!(target instanceof Element)) return
      if (triggerRef.current?.contains(target)) return
      if (target.closest("[data-radix-popper-content-wrapper]")) return
      setOpen(false)
    }
    document.addEventListener("pointerdown", onPointerDown, true)
    return () => document.removeEventListener("pointerdown", onPointerDown, true)
  }, [open])

  const trigger = (
    <button
      ref={triggerRef}
      type="button"
      onClick={() => setOpen((v) => !v)}
      aria-label={menu.label}
      title={menu.label}
      className={[
        "h-8 w-8 inline-flex items-center justify-center rounded-full transition-colors",
        open
          ? "bg-(--auis-bg-hover) text-(--auis-fg-primary)"
          : "text-(--auis-fg-secondary) hover:bg-(--auis-bg-hover) hover:text-(--auis-fg-primary)",
      ].join(" ")}
    >
      <Icon name="tune" size={16} />
    </button>
  )
  return (
    <DropdownMenu
      side="top"
      align="end"
      sideOffset={10}
      aria-label={menu.label}
      open={open}
      onOpenChange={setOpen}
      trigger={menu.anchor ? menu.anchor(trigger) : trigger}
      items={menu.items}
    />
  )
}

/**
 * Takes the side that is not on show out of the tab order and the reading.
 * `mounted` says whether the toolbar is drawn: while it is hidden its nodes
 * leave the page, and the ones that come back are new, so the attribute is set
 * again on every return.
 */
function useInert<T extends HTMLElement>(
  ref: React.RefObject<T | null>,
  inert: boolean,
  mounted: boolean,
) {
  React.useEffect(() => {
    if (mounted) ref.current?.toggleAttribute("inert", inert)
  }, [ref, inert, mounted])
}

function ModeLinks({ modes }: { modes: ReviewModeLink[] }) {
  return (
    <div className="flex items-center gap-1">
      {modes.map((m) => (
        <button
          key={m.id}
          type="button"
          onClick={m.active ? undefined : m.onActivate}
          aria-pressed={!!m.active}
          aria-label={m.label}
          title={m.label}
          className={[
            "h-8 w-8 inline-flex items-center justify-center rounded-full transition-colors",
            m.active
              ? "bg-(--auis-bg-inverse) text-(--auis-fg-on-inverse)"
              : "text-(--auis-fg-secondary) hover:bg-(--auis-bg-hover) hover:text-(--auis-fg-primary)",
          ].join(" ")}
        >
          <Icon name={m.icon} size={16} fill={m.active ? 1 : 0} />
        </button>
      ))}
    </div>
  )
}

type ModeButtonProps = {
  mode: ReviewMode
  icon: string
  label: string
  shortcut?: string
}

function ModeButton({ mode, icon, label, shortcut }: ModeButtonProps) {
  const current = useReviewStore((s) => s.mode)
  const setMode = useReviewStore((s) => s.setMode)
  const active = current === mode
  return (
    <button
      type="button"
      onClick={() => setMode(mode)}
      aria-label={label}
      aria-pressed={active}
      title={shortcut ? `${label} · ${shortcut}` : label}
      className={[
        "h-8 w-8 inline-flex items-center justify-center rounded-full transition-colors",
        active
          ? "bg-(--auis-bg-inverse) text-(--auis-fg-on-inverse)"
          : "text-(--auis-fg-secondary) hover:bg-(--auis-bg-hover) hover:text-(--auis-fg-primary)",
      ].join(" ")}
    >
      <Icon name={icon} size={16} />
    </button>
  )
}

// Magic pointer: finds elements/divs on hover (see ReviewMagicCursor) and
// anchors the pin to the element, cutting down drift. The active state gets an AI
// gradient (Auis tokens) so it stands apart from the plain modes.
function MagicModeButton() {
  const active = useReviewStore((s) => s.mode === "magic")
  const setMode = useReviewStore((s) => s.setMode)
  return (
    <button
      type="button"
      onClick={() => setMode("magic")}
      aria-label="Magic pointer"
      aria-pressed={active}
      title="Magic pointer · finds elements"
      className={[
        "h-8 w-8 inline-flex items-center justify-center rounded-full transition-colors",
        active
          ? "text-(--auis-fg-on-inverse)"
          : "text-(--auis-fg-secondary) hover:bg-(--auis-bg-hover) hover:text-(--auis-fg-primary)",
      ].join(" ")}
      style={
        active
          ? {
              background:
                "linear-gradient(115deg, var(--au-blue-600), var(--au-purple-600), var(--au-pink-600))",
            }
          : undefined
      }
    >
      <Icon name="auto_awesome" size={16} fill={active ? 1 : 0} />
    </button>
  )
}

// Avatar menu: switch the review account / add a new one.
function AccountAvatarMenu() {
  const identity = useReviewStore((s) => s.identity)
  const accounts = useReviewStore((s) => s.accounts)
  const switchIdentity = useReviewStore((s) => s.switchIdentity)
  const addAccount = useReviewStore((s) => s.addAccount)
  const openIdentityModal = useReviewStore((s) => s.openIdentityModal)

  // Controlled and opened on CLICK (not on Radix's pointerdown): the toolbar
  // intercepts pointerdown (useStopDismiss) so it never dismisses dialogs, which
  // would swallow Radix's default trigger. The click goes through normally.
  const [open, setOpen] = React.useState(false)

  if (!identity) return null

  const items: DropdownItem[] = [
    { id: "hdr", isLabel: true, label: "Review account" },
    ...accounts.map((a) => ({
      id: a.id,
      label: a.name,
      checked: a.id === identity.id,
      onSelect: () => void switchIdentity(a.id),
    })),
    { id: "sep", separator: true },
    {
      id: "edit",
      label: "Edit current account",
      icon: "edit",
      onSelect: () => openIdentityModal("edit"),
    },
    {
      id: "add",
      label: "Add another account",
      icon: "person_add",
      onSelect: () => addAccount(),
    },
  ]

  return (
    <DropdownMenu
      side="top"
      align="center"
      sideOffset={10}
      aria-label="Review account"
      open={open}
      onOpenChange={setOpen}
      trigger={
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-label={`Account: ${identity.name} · switch`}
          title="Review account"
          className="mr-0.5 inline-flex rounded-full transition-transform hover:scale-105 focus:outline-none focus-visible:ring-2 focus-visible:ring-(--auis-border-strong)"
        >
          <ReviewAvatar
            authorId={identity.id}
            authorName={identity.name}
            colorToken={identity.colorToken}
            size={28}
          />
        </button>
      }
      items={items}
    />
  )
}

export function ReviewToolbar({
  modes,
  menu,
  hideAtRest = false,
}: {
  modes?: ReviewModeLink[]
  menu?: ReviewToolbarMenu
  /** Hides the collapsed item (the host has another bar in its place). */
  hideAtRest?: boolean
}) {
  const chromeHidden = useChromeHidden()
  const dismissed = useChromeDismissStore((s) => s.dismissed)
  const active = useReviewStore((s) => s.active)
  // `?chrome=0` (states matrix iframes, the PDF generator) hides everything.
  // "Hide until refresh" and `hideAtRest` hide only the collapsed item:
  // Cmd+Shift+Y still opens the bar.
  const hidden = chromeHidden || (!active && (dismissed || hideAtRest))
  const sheetOpen = useReviewStore((s) => s.sheetOpen)
  const toggleSheet = useReviewStore((s) => s.toggleSheet)
  const toggleActive = useReviewStore((s) => s.toggleActive)
  const setExportOpen = useReviewStore((s) => s.setExportOpen)
  const allComments = useReviewStore((s) => s.comments)

  const url = useCurrentUrl()
  const pageComments = useCommentsForUrl(url)
  const openCount = pageComments.filter((c) => c.status === "open").length
  const inReviewCount = allComments.filter((c) => c.status === "in_review").length
  const stopDismiss = useStopDismiss<HTMLDivElement>()

  // The pill and the bar are both mounted (overlapping, absolute) and we
  // measure the natural width of each; the shell animates only `width` between
  // them — so it "widens/shrinks" horizontally, without distorting the content
  // or rising from below. The content crossfades its opacity.
  const pillRef = React.useRef<HTMLDivElement>(null)
  const barRef = React.useRef<HTMLDivElement>(null)
  const [widths, setWidths] = React.useState<{ pill: number; bar: number } | null>(
    null
  )

  // Measured whenever either side changes size — not only when its content
  // changes: the web fonts usually arrive after mount (in a host the chrome
  // links them itself), and a width taken with the fallback font left the
  // shell too wide or too narrow until the next re-measure.
  React.useLayoutEffect(() => {
    const pill = pillRef.current
    const bar = barRef.current
    if (!pill || !bar) return
    const observer = new ResizeObserver(() => {
      const next = { pill: pill.offsetWidth, bar: bar.offsetWidth }
      setWidths((prev) =>
        prev && prev.pill === next.pill && prev.bar === next.bar ? prev : next
      )
    })
    observer.observe(pill)
    observer.observe(bar)
    return () => observer.disconnect()
  }, [hidden])

  const target = widths ? (active ? widths.bar : widths.pill) : undefined

  useInert(barRef, !active, !hidden)
  useInert(pillRef, active, !hidden)

  if (hidden) return null

  return (
    <FloatingFrame
      {...{ [OVERLAY_DATA_ATTR]: "" }}
      ref={stopDismiss}
      style={{ zIndex: REVIEW_Z.toolbar }}
    >
      <div
        className={`pointer-events-auto relative h-11 rounded-full overflow-hidden ${FLOATING_SURFACE}`}
        style={{
          width: target != null ? target : "auto",
          transitionProperty: "width",
          transitionDuration: `${EXPAND_MS}ms`,
          transitionTimingFunction: EXPAND_EASE,
        }}
      >
        {/* Expanded BAR — defines the open width (measured through barRef). */}
        <div
          ref={barRef}
          aria-hidden={!active}
          className={[
            "absolute inset-y-0 left-0 flex items-center gap-1 px-1.5 whitespace-nowrap transition-opacity",
            active ? "opacity-100" : "opacity-0 pointer-events-none",
          ].join(" ")}
          style={{ transitionDuration: "150ms", transitionTimingFunction: EXPAND_EASE }}
        >
          <FloatingHandle />

          {modes && modes.length > 0 && (
            <>
              <ModeLinks modes={modes} />
              <span className="h-5 w-px bg-(--auis-border-subtle)" />
            </>
          )}

          <AccountAvatarMenu />

          <span className="h-5 w-px bg-(--auis-border-subtle)" />

          <ModeButton mode="cursor" icon="arrow_selector_tool" label="Cursor" />
          <ModeButton
            mode="draw"
            icon="draw"
            label="Freehand mark"
            shortcut="⌘⇧K"
          />
          <ModeButton mode="pin" icon="location_on" label="Pin" />
          <MagicModeButton />

          <span className="h-5 w-px bg-(--auis-border-subtle)" />

          <button
            type="button"
            onClick={toggleSheet}
            aria-label={
              inReviewCount > 0
                ? `Comments · ${inReviewCount} in review`
                : "Comments on this screen"
            }
            aria-pressed={sheetOpen}
            title={
              inReviewCount > 0
                ? `Comments · ${inReviewCount} in review`
                : "Comments on this screen"
            }
            className={[
              "relative h-8 inline-flex items-center gap-1 px-2 rounded-full transition-colors",
              sheetOpen
                ? "bg-(--auis-bg-inverse) text-(--auis-fg-on-inverse)"
                : "text-(--auis-fg-secondary) hover:bg-(--auis-bg-hover) hover:text-(--auis-fg-primary)",
            ].join(" ")}
          >
            <Icon name="forum" size={16} />
            {openCount > 0 && (
              <span className="body-xs font-semibold tabular-nums">
                {openCount}
              </span>
            )}
            {inReviewCount > 0 && (
              <span
                className="absolute -top-1 -right-1 min-w-4 h-4 px-1 inline-flex items-center justify-center rounded-full body-xs font-semibold tabular-nums bg-(--au-amber-500) text-(--auis-fg-on-inverse) ring-2 ring-(--auis-bg-raised)"
                aria-hidden="true"
              >
                {inReviewCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setExportOpen(true)}
            aria-label="Export comments"
            title="Export JSON"
            className="h-8 w-8 inline-flex items-center justify-center rounded-full text-(--auis-fg-secondary) hover:bg-(--auis-bg-hover) hover:text-(--auis-fg-primary)"
          >
            <Icon name="ios_share" size={16} />
          </button>
          {menu && <ToolbarMenu menu={menu} />}

          <span className="h-5 w-px bg-(--auis-border-subtle)" />

          <button
            type="button"
            onClick={toggleActive}
            aria-label="Close Review Mode"
            title="Close (⌘⇧Y)"
            className="h-8 w-8 inline-flex items-center justify-center rounded-full text-(--auis-fg-secondary) hover:bg-(--auis-bg-hover) hover:text-(--auis-fg-primary)"
          >
            <Icon name="close" size={16} />
          </button>
        </div>

        {/* Collapsed ITEM — the symbol alone, shown while inactive (measured
            through pillRef). The handle unfolds on hover. */}
        <div
          ref={pillRef}
          aria-hidden={active}
          className={[
            "absolute inset-y-0 left-0 flex items-center transition-opacity",
            active ? "opacity-0 pointer-events-none" : "opacity-100",
          ].join(" ")}
          style={{ transitionDuration: "150ms", transitionTimingFunction: EXPAND_EASE }}
        >
          <FloatingHandle reveal="hover" />
          <button
            type="button"
            onClick={toggleActive}
            aria-label="Open Review Mode (⌘⇧Y)"
            title="Open Review Mode (⌘⇧Y)"
            className="h-11 w-11 shrink-0 inline-flex items-center justify-center rounded-full text-(--auis-fg-primary) outline-hidden transition-opacity hover:opacity-70 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-(--auis-border-strong)"
          >
            <AuisMark height={16} />
          </button>
        </div>
      </div>
    </FloatingFrame>
  )
}
