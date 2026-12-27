"use client"

import * as React from "react"
import { Icon } from "../primitives/Icon"
import { cn } from "../primitives/cn"
import { useStopDismiss } from "../review/useStopDismiss"
import {
  BAR_EDGE,
  barMaxWidth,
  clampBarOffset,
  type BarOffset,
} from "./barPosition"
import { useBarPositionStore } from "./barPositionStore"

/** Step of the arrow keys on the handle; with Shift, four times as far. */
const KEY_STEP = 16

function subscribeResize(onChange: () => void) {
  window.addEventListener("resize", onChange)
  return () => window.removeEventListener("resize", onChange)
}

/**
 * The surface the collapsed item and the Review bar share: translucent, with
 * the page blurred behind it. The chrome's own tokens: a bar drawn outside the
 * chrome's scope (the host's own modes) writes the same recipe with its tokens.
 */
export const FLOATING_SURFACE =
  "bg-(--auis-bg-raised)/40 backdrop-blur-md ring-1 ring-(--auis-border-subtle) shadow-lg"

type HandleBinding = {
  ref: (node: HTMLButtonElement | null) => void
  dragging: boolean
  onPointerDownCapture: React.PointerEventHandler<HTMLButtonElement>
  onPointerMove: React.PointerEventHandler<HTMLButtonElement>
  onPointerUp: React.PointerEventHandler<HTMLButtonElement>
  onPointerCancel: React.PointerEventHandler<HTMLButtonElement>
  onKeyDown: React.KeyboardEventHandler<HTMLButtonElement>
}

const HandleContext = React.createContext<HandleBinding | null>(null)

/**
 * The positioned frame of the Auis floating item: the collapsed item (the
 * symbol alone), the Review bar and the bars of the host's other modes use this
 * same frame and the same position (`useBarPositionStore`). The default is the
 * bottom centre. The six-dot handle (`FloatingHandle`) sits inside each surface
 * and moves the item by drag or with the arrow keys.
 *
 * The frame positions itself with inline styles, so it needs no stylesheet and
 * works the same inside and outside the chrome's scope.
 *
 * The handle stops the native `pointerdown`, like the Review bar
 * (`useStopDismiss`), so a drag never closes a modal or menu open on the page.
 * With propagation stopped React's `onPointerDown` does not fire; the drag
 * starts on `onPointerDownCapture`, which React delivers in the capture phase,
 * before the native listener.
 */
export const FloatingFrame = React.forwardRef<
  HTMLDivElement,
  React.ComponentPropsWithoutRef<"div"> & {
    /** Side gap to the window's edge, in pixels. Default: the minimum. */
    gutter?: number
  }
>(function FloatingFrame(
  { children, className, style, gutter = BAR_EDGE, ...rest },
  ref,
) {
  const frameRef = React.useRef<HTMLDivElement | null>(null)
  const offset = useBarPositionStore((s) => s.offset)
  const load = useBarPositionStore((s) => s.load)
  const setOffset = useBarPositionStore((s) => s.setOffset)
  const persist = useBarPositionStore((s) => s.persist)
  const [size, setSize] = React.useState({ width: 0, height: 0 })
  const [dragging, setDragging] = React.useState(false)
  const dragRef = React.useRef<{ x: number; y: number; start: BarOffset } | null>(null)
  const stopHandleDismiss = useStopDismiss<HTMLButtonElement>()

  // On the server and during hydration the window measures 0: the saved
  // position goes in unclamped until the first client render.
  const viewportWidth = React.useSyncExternalStore(
    subscribeResize,
    () => window.innerWidth,
    () => 0,
  )
  const viewportHeight = React.useSyncExternalStore(
    subscribeResize,
    () => window.innerHeight,
    () => 0,
  )
  const viewport = { width: viewportWidth, height: viewportHeight }

  React.useEffect(() => {
    load()
  }, [load])

  // The width follows the content: the Review bar animates between the item
  // and the open bar, and the State Mode bar changes with the screen's axes.
  React.useEffect(() => {
    const node = frameRef.current
    if (!node) return
    const observer = new ResizeObserver(() => {
      const next = { width: node.offsetWidth, height: node.offsetHeight }
      setSize((prev) =>
        prev.width === next.width && prev.height === next.height ? prev : next,
      )
    })
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  const clamp = (next: BarOffset) =>
    viewport.width > 0 ? clampBarOffset(next, size, viewport, gutter) : next
  const placed = clamp(offset)

  const setRefs = React.useCallback(
    (node: HTMLDivElement | null) => {
      frameRef.current = node
      if (typeof ref === "function") ref(node)
      else if (ref) ref.current = node
    },
    [ref],
  )

  const endDrag = () => {
    if (!dragRef.current) return
    dragRef.current = null
    setDragging(false)
    persist()
  }

  const handle: HandleBinding = {
    ref: stopHandleDismiss,
    dragging,
    onPointerDownCapture: (event) => {
      if (event.button !== 0) return
      event.preventDefault()
      event.currentTarget.setPointerCapture(event.pointerId)
      dragRef.current = { x: event.clientX, y: event.clientY, start: placed }
      setDragging(true)
    },
    onPointerMove: (event) => {
      const drag = dragRef.current
      if (!drag) return
      setOffset(
        clamp({
          x: drag.start.x + (event.clientX - drag.x),
          bottom: drag.start.bottom - (event.clientY - drag.y),
        }),
      )
    },
    onPointerUp: endDrag,
    onPointerCancel: endDrag,
    onKeyDown: (event) => {
      const step = event.shiftKey ? KEY_STEP * 4 : KEY_STEP
      const { x, bottom } = placed
      const next =
        event.key === "ArrowLeft"
          ? { x: x - step, bottom }
          : event.key === "ArrowRight"
            ? { x: x + step, bottom }
            : event.key === "ArrowUp"
              ? { x, bottom: bottom + step }
              : event.key === "ArrowDown"
                ? { x, bottom: bottom - step }
                : null
      if (!next) return
      event.preventDefault()
      setOffset(clamp(next))
      persist()
    },
  }

  return (
    <div
      ref={setRefs}
      {...rest}
      className={cn("group/auis-float", className)}
      style={{
        ...style,
        position: "fixed",
        width: "max-content",
        left: `calc(50% + ${placed.x}px)`,
        bottom: placed.bottom,
        transform: "translateX(-50%)",
        maxWidth: barMaxWidth(gutter),
      }}
    >
      <HandleContext.Provider value={handle}>{children}</HandleContext.Provider>
    </div>
  )
})

/**
 * The drag handle of the floating item, inside the surface. `hover` keeps it
 * folded (zero width) until the pointer is over the item, keyboard focus
 * reaches it or a drag is running; that is the collapsed item's. The open bars
 * use `always`.
 */
export function FloatingHandle({
  reveal = "always",
}: {
  reveal?: "always" | "hover"
}) {
  const handle = React.useContext(HandleContext)
  if (!handle) return null
  const { ref, dragging, ...events } = handle
  return (
    <button
      type="button"
      ref={ref}
      aria-label="Move the Auis item. With the handle focused, use the arrow keys."
      title="Drag to move"
      data-dragging={dragging || undefined}
      {...events}
      className={cn(
        "flex h-8 shrink-0 cursor-grab touch-none items-center justify-center overflow-hidden rounded-full text-(--auis-fg-tertiary) outline-hidden hover:text-(--auis-fg-primary) active:cursor-grabbing focus-visible:ring-2 focus-visible:ring-(--auis-border-strong)",
        reveal === "always"
          ? "w-5"
          : "pointer-events-none w-0 opacity-0 transition-[width,opacity] duration-au-fast group-hover/auis-float:pointer-events-auto group-hover/auis-float:w-6 group-hover/auis-float:opacity-100 focus-visible:pointer-events-auto focus-visible:w-6 focus-visible:opacity-100 data-dragging:pointer-events-auto data-dragging:w-6 data-dragging:opacity-100",
      )}
    >
      <Icon name="drag_indicator" size={16} />
    </button>
  )
}
