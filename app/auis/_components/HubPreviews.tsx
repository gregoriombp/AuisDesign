import type { CSSProperties, ReactNode } from "react"
import type { Brand } from "@/app/auis/_data/brand"
import { AuLogo } from "@/components/ui/AuLogo"
import { AuPill } from "@/components/ui/AuPill"
import { Icon } from "@/components/ui/Icon"
import { cn } from "@/lib/utils"

/**
 * The small drawings on the hub's cards. Each one hints at what its tool
 * shows, built from tokens and Au* pieces so it follows the theme. They are
 * decoration: every root is `aria-hidden`, and nothing in them takes focus.
 */

export type ToolPreviewKind = "review" | "styleguide" | "flow" | "states" | "figma"

const GRID: CSSProperties = {
  backgroundImage:
    "linear-gradient(var(--border-subtle) 1px, transparent 1px), linear-gradient(90deg, var(--border-subtle) 1px, transparent 1px)",
  backgroundSize: "32px 32px",
  backgroundPosition: "center",
}

const CHIP = "border border-border-subtle bg-bg-raised"
const BAR = "block rounded-full bg-bg-muted"
const INK = "block rounded-full bg-(--fg-primary) opacity-75"
const MICRO = "text-xs leading-none"

export function PreviewStage({
  label,
  badge,
  align = "center",
  children,
}: {
  label: string
  badge?: ReactNode
  align?: "center" | "end"
  children: ReactNode
}) {
  return (
    <div
      className={cn(
        "relative flex h-60 justify-center overflow-hidden bg-bg-surface dark:bg-bg-canvas",
        align === "end" ? "items-end" : "items-center",
      )}
      style={GRID}
    >
      <span className={cn(MICRO, "absolute top-4 left-5 tabular-nums text-fg-tertiary")}>
        {label}
      </span>
      {badge && <span className="absolute top-3 right-4">{badge}</span>}
      {children}
    </div>
  )
}

function Initials({ children }: { children: string }) {
  return (
    <span className="inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-bg-muted text-3xs font-medium text-fg-secondary">
      {children}
    </span>
  )
}

/** A product window, cut by the bottom of the stage. */
export function ProjectPreview({ brand }: { brand: Brand }) {
  const nav = ["forum", "group", "hub", "settings"]
  const bars = ["h-1/3", "h-1/2", "h-2/5", "h-3/5", "h-1/2", "h-2/3", "h-3/5", "h-4/5", "h-3/4"]
  return (
    <div
      aria-hidden="true"
      className={cn(
        CHIP,
        "flex h-49 w-5/6 max-w-140 overflow-hidden rounded-t-xl border-b-0 shadow-md sm:w-3/4",
      )}
    >
      <div className="hidden w-34 shrink-0 flex-col gap-1.5 border-r border-border-subtle px-2.5 py-3.5 text-fg-tertiary sm:flex">
        <span className="flex h-6 items-center px-1.5 pb-1 text-fg-primary">
          <AuLogo variant="mark" height={16} brand={brand} />
        </span>
        <span className="flex items-center gap-2 rounded-xs bg-bg-muted px-1.5 py-1 text-fg-primary">
          <Icon name="home" size={16} />
          <span className={cn(INK, "h-1 w-12")} />
        </span>
        {nav.map((name) => (
          <span key={name} className="flex items-center gap-2 px-1.5 py-1">
            <Icon name={name} size={16} />
            <span className={cn(BAR, "h-1 w-11")} />
          </span>
        ))}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-3.5 px-5 pt-4.5">
        <div className="flex items-center justify-between">
          <span className={cn(INK, "h-2 w-30")} />
          <span className="block h-5.5 w-16 rounded-full border border-border-subtle bg-bg-muted" />
        </div>
        <div className="grid grid-cols-3 gap-2.5">
          {["w-3/5", "w-1/2", "w-2/5"].map((width) => (
            <span
              key={width}
              className="flex flex-col gap-2 rounded-md border border-border-subtle p-2.5"
            >
              <span className={cn(BAR, "h-1 w-1/2")} />
              <span className={cn(INK, "h-2.5", width)} />
            </span>
          ))}
        </div>
        <div className="flex flex-1 items-end gap-1.5">
          {bars.map((height, i) => (
            <span key={i} className={cn("flex-1 rounded-t-xs bg-bg-muted", height)} />
          ))}
          <span className="h-11/12 flex-1 rounded-t-xs bg-(--accent-brand)" />
        </div>
      </div>
    </div>
  )
}

function ReviewPreview() {
  return (
    <div aria-hidden="true" className="relative h-38 w-59">
      <span className="absolute top-0 left-0 flex size-6 items-center justify-center rounded-full rounded-bl-xs bg-bg-inverse text-xs leading-none font-medium text-fg-on-inverse shadow-sm">
        1
      </span>
      <span
        className={cn(
          CHIP,
          "absolute right-0 bottom-0 flex size-6 items-center justify-center rounded-full rounded-br-xs text-xs leading-none font-medium shadow-sm",
        )}
      >
        2
      </span>
      <div
        className={cn(
          CHIP,
          "absolute top-5 left-5 flex w-48 flex-col gap-2.5 rounded-lg p-3 shadow-md",
        )}
      >
        <div className="flex items-center gap-2">
          <Initials>AB</Initials>
          <span className={cn(INK, "h-1.5 w-12")} />
          <span className="flex-1" />
          <AuPill variant="neutral">Open</AuPill>
        </div>
        <span className={cn(BAR, "h-1.5 w-full")} />
        <span className={cn(BAR, "h-1.5 w-3/4")} />
      </div>
    </div>
  )
}

function StyleguidePreview() {
  const edge = "ring-1 ring-inset ring-(--border-default)"
  const swatches = [
    cn("bg-(--au-gray-1100)", edge),
    "bg-(--au-gray-700)",
    "bg-(--au-gray-400)",
    cn("bg-(--au-gray-200)", edge),
    "bg-(--au-emerald-600)",
    "bg-(--au-blue-600)",
  ]
  return (
    <div
      aria-hidden="true"
      className={cn(CHIP, "flex w-53 flex-col gap-4 rounded-xl p-4.5 shadow-md")}
    >
      <div className="flex items-baseline justify-between">
        <span className="text-2xl leading-none font-medium tracking-heading text-fg-primary">
          Aa
        </span>
        <span className="font-mono text-2xs text-fg-tertiary">accent-brand</span>
      </div>
      <div className="flex gap-2">
        {swatches.map((swatch) => (
          <span key={swatch} className={cn("block size-6 rounded-full", swatch)} />
        ))}
      </div>
    </div>
  )
}

function FlowNode({ size = "md", active }: { size?: "md" | "sm"; active?: boolean }) {
  return (
    <span
      className={cn(
        "flex shrink-0 flex-col gap-1.5 rounded-md bg-bg-raised p-2",
        size === "md" ? "h-19 w-16" : "h-12 w-14",
        active
          ? "border border-border-strong shadow-md"
          : "border border-border-subtle shadow-sm",
      )}
    >
      <span className={cn(active ? INK : BAR, "h-1 w-3/5")} />
      <span className={cn("block rounded-xs bg-bg-muted", size === "md" ? "h-5.5" : "h-3.5")} />
      {size === "md" && <span className={cn(BAR, "h-1 w-1/2")} />}
    </span>
  )
}

/**
 * A flow from left to right. The wide card has room for two more steps, drawn
 * only from the breakpoint where the card is wide.
 */
function FlowPreview({ wide }: { wide?: boolean }) {
  const line = "block h-px shrink-0 bg-(--border-strong)"
  return (
    <div aria-hidden="true" className="flex items-center">
      <FlowNode active />
      <span className={cn(line, "w-6")} />
      <FlowNode />
      {wide && (
        <span className="hidden items-center lg:flex">
          <span className={cn(line, "w-6")} />
          <FlowNode />
          <span className={cn(line, "w-6")} />
          <FlowNode />
        </span>
      )}
      <span className={cn(line, "w-4.5")} />
      <div className="relative flex flex-col gap-3">
        <span className="absolute top-6 bottom-6 left-0 w-px bg-(--border-strong)" />
        {["a", "b"].map((key) => (
          <span key={key} className="flex items-center">
            <span className={cn(line, "w-4")} />
            <FlowNode size="sm" />
          </span>
        ))}
      </div>
    </div>
  )
}

function StateFrame({
  icon,
  label,
  className,
}: {
  icon: string
  label: string
  className?: string
}) {
  return (
    <div className={cn("flex flex-col items-center gap-2.5", className)}>
      <span
        className={cn(
          CHIP,
          "flex h-26 w-20 flex-col items-center justify-center gap-2 rounded-md text-fg-tertiary shadow-sm",
        )}
      >
        <Icon name={icon} size={20} />
        <span className={cn(BAR, "h-1 w-1/2")} />
      </span>
      <span className={cn(MICRO, "text-fg-tertiary")}>{label}</span>
    </div>
  )
}

/** One screen in several scenarios. The wide card shows five of them. */
function StatesPreview({ wide }: { wide?: boolean }) {
  return (
    <div aria-hidden="true" className="flex items-end gap-3">
      {wide && <StateFrame icon="check_circle" label="Default" className="hidden lg:flex" />}
      <StateFrame icon="inbox" label="Empty" />
      <div className="flex -translate-y-2.5 flex-col items-center gap-2.5">
        <span className="flex h-28 w-22 flex-col gap-2 rounded-md border border-border-strong bg-bg-raised p-3 shadow-md">
          <span className={cn(BAR, "h-1.5 w-2/3")} />
          <span className="block h-6 rounded-xs bg-bg-muted" />
          <span className={cn(BAR, "h-1 w-full")} />
          <span className={cn(BAR, "h-1 w-3/5")} />
          <span className={cn(BAR, "h-1 w-3/4")} />
        </span>
        <span className={cn(MICRO, "font-medium text-fg-primary")}>Loading</span>
      </div>
      <StateFrame icon="lock" label="No access" />
      {wide && <StateFrame icon="error" label="Error" className="hidden lg:flex" />}
    </div>
  )
}

/** A frame as it comes from the design file, and the screen built from it. */
function FigmaPreview() {
  const outline = "block border border-dashed border-border-strong"
  const handle = "absolute size-1.5 border border-border-strong bg-bg-raised"
  return (
    <div aria-hidden="true" className="flex items-center gap-3.5">
      <span className="relative -rotate-3">
        <span className={cn(CHIP, "flex h-31 w-25 flex-col gap-2 rounded-sm p-3 shadow-sm")}>
          <span className={cn(outline, "h-2 w-3/5 rounded-xs")} />
          <span className={cn(outline, "h-9 rounded-xs")} />
          <span className="block h-1.5 w-4/5 border-b border-dashed border-border-strong" />
          <span className={cn(outline, "h-3.5 w-1/2 rounded-full")} />
        </span>
        <span className={cn(handle, "-top-0.5 -left-0.5")} />
        <span className={cn(handle, "-top-0.5 -right-0.5")} />
        <span className={cn(handle, "-bottom-0.5 -left-0.5")} />
        <span className={cn(handle, "-right-0.5 -bottom-0.5")} />
      </span>
      <Icon name="arrow_forward" size={20} className="text-fg-tertiary" />
      <span className={cn(CHIP, "flex h-31 w-25 flex-col gap-2 rounded-md p-3 shadow-md")}>
        <span className={cn(INK, "h-2 w-3/5")} />
        <span className="block h-9 rounded-xs border border-border-subtle bg-bg-muted" />
        <span className={cn(BAR, "h-1 w-4/5")} />
        <span className="block h-4 w-1/2 rounded-full bg-bg-inverse" />
      </span>
    </div>
  )
}

export function ToolPreview({ kind, wide }: { kind: ToolPreviewKind; wide?: boolean }) {
  switch (kind) {
    case "review":
      return <ReviewPreview />
    case "styleguide":
      return <StyleguidePreview />
    case "flow":
      return <FlowPreview wide={wide} />
    case "states":
      return <StatesPreview wide={wide} />
    case "figma":
      return <FigmaPreview />
  }
}
