// Layers that a `?ge=` recipe opened and left on screen: a menu, a modal, a
// side panel. The next State Mode interaction closes them before it starts.
// Without this, its target stays behind the previous interaction's modal.

/** The suspended layers of a screen: Radix poppers, AuModal and AuSheet. */
export const OPEN_LAYER_SELECTOR = "[data-radix-popper-content-wrapper], .au-modal-scrim, .au-sheet-scrim"

const TRIES = 6
const WAIT_MS = 140

// Layers already open when the last recipe started. They belong to the
// scenario (a modal the URL itself opens) and are not closed.
let beforeRun: Set<Element> | null = null

/** The FlowStateDriver calls this at the start of each recipe. */
export function markGeRunStart(): void {
  beforeRun = new Set(document.querySelectorAll(OPEN_LAYER_SELECTOR))
}

function leftovers(): Element[] {
  const kept = beforeRun
  if (!kept) return []
  return Array.from(document.querySelectorAll(OPEN_LAYER_SELECTOR)).filter((layer) => !kept.has(layer))
}

/**
 * Closes what opened since the last recipe started. Each Escape closes the top
 * layer: the wait between them covers the exit animation.
 */
export async function closeGeLeftovers(): Promise<void> {
  for (let attempt = 0; attempt < TRIES && leftovers().length > 0; attempt++) {
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }))
    await new Promise<void>((resolve) => setTimeout(resolve, WAIT_MS))
  }
  beforeRun = null
}
