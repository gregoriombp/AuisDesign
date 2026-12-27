// Position of the Auis floating item (the collapsed item and the open bars of
// Review, Edit and State Mode). `x` is the distance from the item's centre to
// the window's centre and `bottom` the distance to the bottom edge: the default
// is the bottom centre, and a centred item stays centred when the window
// changes size. The saved value is the preference; the render clamps it to the
// current width, so an open bar near an edge stays whole inside the window and
// the collapsed item returns to the saved point. It lives in the browser's
// localStorage as a convenience for whoever uses it, so every read and write
// is allowed to fail.

export interface BarOffset {
  x: number
  bottom: number
}

interface Size {
  width: number
  height: number
}

/** The bottom centre, where the Review pill used to sit. */
export const DEFAULT_BAR_OFFSET: BarOffset = { x: 0, bottom: 16 }

/** Smallest gap to the window's edge. */
export const BAR_EDGE = 8

/** Widest the item gets: the window minus the gap on each side. */
export function barMaxWidth(gutter: number = BAR_EDGE): string {
  return `calc(100vw - ${2 * gutter}px)`
}

export const BAR_POSITION_KEY = "auis-bar:position"

/**
 * Keeps the item whole inside the window. `gutter` is the side gap: the State
 * Mode bar asks for a wider one than the minimum.
 */
export function clampBarOffset(
  offset: BarOffset,
  bar: Size,
  viewport: Size,
  gutter: number = BAR_EDGE,
): BarOffset {
  const half = viewport.width / 2
  const minX = gutter + bar.width / 2 - half
  const maxX = half - bar.width / 2 - gutter
  // An item wider than the allowed band: centre it in the band.
  const x = minX > maxX ? (minX + maxX) / 2 : Math.min(Math.max(offset.x, minX), maxX)
  const maxBottom = Math.max(BAR_EDGE, viewport.height - bar.height - BAR_EDGE)
  return {
    x: Math.round(x),
    bottom: Math.round(Math.min(Math.max(offset.bottom, BAR_EDGE), maxBottom)),
  }
}

/** The saved position, or null when there is no readable one. */
export function parseBarOffset(raw: string | null): BarOffset | null {
  if (!raw) return null
  try {
    const data = JSON.parse(raw) as Partial<BarOffset> | null
    if (
      data &&
      typeof data.x === "number" &&
      typeof data.bottom === "number" &&
      Number.isFinite(data.x) &&
      Number.isFinite(data.bottom)
    ) {
      return { x: data.x, bottom: data.bottom }
    }
  } catch {
    // A corrupt value: back to the bottom centre.
  }
  return null
}

export function loadBarOffset(): BarOffset | null {
  try {
    return parseBarOffset(window.localStorage.getItem(BAR_POSITION_KEY))
  } catch {
    return null
  }
}

export function saveBarOffset(offset: BarOffset): void {
  try {
    window.localStorage.setItem(BAR_POSITION_KEY, JSON.stringify(offset))
  } catch {
    // No storage (private tab, quota): the position holds until a reload.
  }
}
