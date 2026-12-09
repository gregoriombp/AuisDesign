// The FlowStateDriver's animated cursor: an arrow that leaves from the last
// point the person clicked, travels across the screen to the target of each
// step and shows the click. Plain DOM, no React: the driver calls `approach`
// between finding the target and clicking it, so a re-render of the screen
// does not interrupt the trip.
//
// Not used in the states matrix and the UX-flow previews (iframes) or in
// headless scripts: there the recipe runs without a cursor, at its usual pace.

/** Marks the cursor layer as Auis chrome, so probes and the review skip it. */
export const GE_CURSOR_ATTR = "data-auis-ge-cursor"

const CURSOR_Z = 2147483000
const TRAVEL_MIN_MS = 420
const TRAVEL_MAX_MS = 1100
const TRAVEL_MS_PER_PX = 0.8
const CORRECTION_MS = 220
const PRESS_MS = 260
const RIPPLE_MS = 460
const LINGER_MS = 1600
const FADE_MS = 240
/** The ring follows the target's radius, with this gap around it. */
const RING_GAP = 4
/** A wide or tall target: the arrow stops near its top-left corner, not in the middle. */
const AIM_MAX_X = 180
const AIM_MAX_Y = 30

const ARROW_SVG =
  '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
  '<path d="M4.5 2.5 19.6 10.9l-6.7 1.7-2.4 6.7L4.5 2.5Z" fill="var(--fg-primary)" ' +
  'stroke="var(--bg-raised)" stroke-width="1.6" stroke-linejoin="round"/></svg>'
/** The tip of the arrow inside the 24 px SVG. */
const HOTSPOT = { x: 4.5, y: 2.5 }

type Point = { x: number; y: number }

let layer: HTMLDivElement | null = null
let arrow: HTMLDivElement | null = null
let ring: HTMLDivElement | null = null
let position: Point | null = null
let lastPointer: Point | null = null
let tracking = false
let hideTimer: ReturnType<typeof setTimeout> | null = null

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

function reducedMotion(): boolean {
  return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false
}

/**
 * Keeps the point of the last real click. The animated cursor leaves from it:
 * whoever picks an interaction in State Mode sees the arrow leave the menu item.
 */
export function trackGePointer() {
  if (tracking || typeof window === "undefined") return
  tracking = true
  window.addEventListener(
    "pointerdown",
    (event) => {
      if (event.isTrusted) lastPointer = { x: event.clientX, y: event.clientY }
    },
    { capture: true, passive: true },
  )
}

function ensureLayer() {
  if (layer?.isConnected && arrow && ring) return
  layer = document.createElement("div")
  layer.setAttribute(GE_CURSOR_ATTR, "")
  layer.setAttribute("aria-hidden", "true")
  layer.style.cssText = `position:fixed;inset:0;z-index:${CURSOR_Z};pointer-events:none;overflow:hidden;`

  ring = document.createElement("div")
  ring.style.cssText =
    "position:absolute;left:0;top:0;opacity:0;box-sizing:border-box;" +
    "border:2px solid var(--au-blue-500);" +
    "background:color-mix(in srgb, var(--au-blue-500) 8%, transparent);" +
    `transition:opacity ${FADE_MS}ms ease-out;`

  arrow = document.createElement("div")
  arrow.innerHTML = ARROW_SVG
  arrow.style.cssText =
    "position:absolute;left:0;top:0;width:24px;height:24px;opacity:0;will-change:transform;" +
    "filter:drop-shadow(0 1px 2px color-mix(in srgb, var(--fg-primary) 35%, transparent));" +
    `transition:opacity ${FADE_MS}ms ease-out;`

  layer.append(ring, arrow)
  document.body.append(layer)
}

function place(point: Point, scale = 1) {
  if (!arrow) return
  arrow.style.transform = `translate(${point.x - HOTSPOT.x}px, ${point.y - HOTSPOT.y}px) scale(${scale})`
}

function startPoint(): Point {
  if (position) return position
  if (lastPointer) return lastPointer
  // Page load, no earlier click: the arrow rises from the bottom, where the Auis toolbar sits.
  return { x: window.innerWidth / 2, y: window.innerHeight - 72 }
}

function aimAt(rect: DOMRect): Point {
  const x = rect.left + Math.min(rect.width / 2, AIM_MAX_X)
  const y = rect.top + Math.min(rect.height / 2, AIM_MAX_Y)
  return {
    x: Math.min(Math.max(x, 8), window.innerWidth - 8),
    y: Math.min(Math.max(y, 8), window.innerHeight - 8),
  }
}

const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)

/** An arced path: a quadratic curve with its control point off the straight line. */
function arcFrames(from: Point, to: Point): Keyframe[] {
  const dx = to.x - from.x
  const dy = to.y - from.y
  const distance = Math.hypot(dx, dy)
  const bend = Math.min(distance * 0.14, 90)
  const control = {
    x: (from.x + to.x) / 2 + (distance ? (-dy / distance) * bend : 0),
    y: (from.y + to.y) / 2 + (distance ? (dx / distance) * bend : 0),
  }
  const samples = 18
  return Array.from({ length: samples + 1 }, (_, i) => {
    const t = easeInOut(i / samples)
    const x = (1 - t) * (1 - t) * from.x + 2 * (1 - t) * t * control.x + t * t * to.x
    const y = (1 - t) * (1 - t) * from.y + 2 * (1 - t) * t * control.y + t * t * to.y
    return { transform: `translate(${x - HOTSPOT.x}px, ${y - HOTSPOT.y}px) scale(1)` }
  })
}

async function travel(to: Point, duration: number) {
  if (!arrow) return
  const from = position ?? startPoint()
  position = to
  if (reducedMotion() || duration <= 0 || typeof arrow.animate !== "function") {
    place(to)
    return
  }
  place(from)
  const animation = arrow.animate(arcFrames(from, to), { duration, easing: "linear", fill: "forwards" })
  // In a background tab the animation does not paint and `finished` is late:
  // the clock ends the wait on time.
  await Promise.race([animation.finished.catch(() => undefined), sleep(duration + 250)])
  place(to)
  animation.cancel()
}

function showRing(rect: DOMRect, radius: string) {
  if (!ring) return
  ring.style.width = `${rect.width + RING_GAP * 2}px`
  ring.style.height = `${rect.height + RING_GAP * 2}px`
  ring.style.transform = `translate(${rect.left - RING_GAP}px, ${rect.top - RING_GAP}px)`
  ring.style.borderRadius = radius
  ring.style.opacity = "1"
}

function ringRadius(target: HTMLElement): string {
  const own = Number.parseFloat(getComputedStyle(target).borderTopLeftRadius) || 0
  return `${Math.min(own, 999) + RING_GAP}px`
}

/**
 * Moves the arrow to the target and rings it. The target is scrolled into view
 * before it is measured, with the same scroll as `fireClick`, so the click that
 * follows does not move the screen under the arrow.
 */
export async function approachWithGeCursor(target: HTMLElement) {
  ensureLayer()
  if (!arrow || !ring) return
  if (hideTimer) {
    clearTimeout(hideTimer)
    hideTimer = null
  }
  ring.style.opacity = "0"
  target.scrollIntoView({ block: "center", behavior: "instant" as ScrollBehavior })

  const from = startPoint()
  const first = aimAt(target.getBoundingClientRect())
  if (!position) place(from)
  position = from
  arrow.style.opacity = "1"
  const distance = Math.hypot(first.x - from.x, first.y - from.y)
  await travel(first, Math.min(TRAVEL_MAX_MS, Math.max(TRAVEL_MIN_MS, 300 + distance * TRAVEL_MS_PER_PX)))

  // A window that was still animating when the arrow left: the target moved during the trip.
  if (target.isConnected) {
    const settled = aimAt(target.getBoundingClientRect())
    if (Math.hypot(settled.x - first.x, settled.y - first.y) > 6) await travel(settled, CORRECTION_MS)
    showRing(target.getBoundingClientRect(), ringRadius(target))
  }
}

/** Shows the click: the arrow shrinks and a ripple opens at its tip. */
export async function pressGeCursor() {
  if (!layer || !arrow || !position) return
  if (reducedMotion()) {
    await sleep(120)
    return
  }
  const point = position
  const ripple = document.createElement("div")
  ripple.style.cssText =
    "position:absolute;left:0;top:0;width:16px;height:16px;border-radius:999px;box-sizing:border-box;" +
    "border:2px solid var(--au-blue-500);" +
    `transform:translate(${point.x - 8}px, ${point.y - 8}px) scale(0.6);`
  layer.insertBefore(ripple, arrow)
  ripple
    .animate(
      [
        { transform: `translate(${point.x - 8}px, ${point.y - 8}px) scale(0.6)`, opacity: 0.9 },
        { transform: `translate(${point.x - 8}px, ${point.y - 8}px) scale(3.2)`, opacity: 0 },
      ],
      { duration: RIPPLE_MS, easing: "ease-out", fill: "forwards" },
    )
    .finished.catch(() => undefined)
    .then(() => ripple.remove())
  setTimeout(() => ripple.remove(), RIPPLE_MS + 400)
  arrow.animate(
    [
      { transform: arrow.style.transform },
      { transform: arrow.style.transform.replace("scale(1)", "scale(0.82)") },
      { transform: arrow.style.transform },
    ],
    { duration: PRESS_MS, easing: "ease-out" },
  )
  await sleep(PRESS_MS / 2)
}

/** After the click the target usually moves (a window opens, a menu closes): the ring goes. */
export function clearGeCursorRing() {
  if (ring) ring.style.opacity = "0"
}

/** End of the recipe: the arrow stays a moment on the last target and fades. */
export function releaseGeCursor(lingerMs = LINGER_MS) {
  if (hideTimer) clearTimeout(hideTimer)
  hideTimer = setTimeout(() => {
    hideTimer = null
    if (arrow) arrow.style.opacity = "0"
    if (ring) ring.style.opacity = "0"
    setTimeout(() => {
      if (hideTimer) return
      layer?.remove()
      layer = arrow = ring = null
      position = null
    }, FADE_MS + 40)
  }, lingerMs)
}
