// The FlowStateDriver's `?ge=` recipe: reading the steps, running them, and the
// contract with scripts that load screens. No React and no DOM: the driver
// injects the lookup, the click, the cursor and the clock, and the tests inject
// fakes.

export const GE_START_DELAY_MS = 400
export const GE_STEP_TIMEOUT_MS = 5000
export const GE_POLL_MS = 120
export const GE_SETTLE_MS = 350

/**
 * A global a headless script sets with `addInitScript` before the load. Set to
 * `true`, the page load's recipe runs without the click on "Replay". A URL
 * cannot set it, so a shared link still waits for whoever opens it to approve.
 */
export const GE_AUTOPLAY_GLOBAL = "__auisGeAutoplay"

/** Attributes on `<html>` that record the progress of the most recent recipe. */
export const GE_ATTR = {
  status: "data-ge-status",
  failedStep: "data-ge-failed-step",
  failReason: "data-ge-fail-reason",
  /**
   * On the element of the last step that had a target, so whoever photographs
   * the screen knows where the recipe ended.
   */
  target: "data-ge-target",
} as const

export type GeStatus = "awaiting" | "driving" | "done" | "failed"
export type GeFailReason = "missing" | "destructive"

/**
 * `point` marks a step that only points at its target (`pc:` and `pt:`): the
 * cursor travels to it and does not click. Without a cursor, the step only
 * checks that the target exists.
 */
export type GeStep =
  | { raw: string; kind: "wait"; ms: number }
  | { raw: string; kind: "css"; selector: string; point?: true }
  | { raw: string; kind: "text"; text: string; point?: true }

export type GeTargetStep = Exclude<GeStep, { kind: "wait" }>

export type GeResult =
  | { status: "done" }
  | { status: "failed"; step: string; reason: GeFailReason }
  | { status: "cancelled" }

export type GeRunnerDeps<T> = {
  find: (step: GeTargetStep) => T | null
  click: (target: T) => void
  isDestructive: (target: T) => boolean
  sleep: (ms: number) => Promise<void>
  /** True when another run replaced this one. Stops before the next click. */
  isCancelled: () => boolean
  now?: () => number
  /**
   * Moves the animated cursor to the target before the click or the pointing.
   * Without it (the states matrix, headless scripts) the click is immediate.
   */
  approach?: (target: T, step: GeTargetStep) => Promise<void>
  /** Start of each step, with its position in the list. */
  onStepStart?: (index: number, step: GeStep) => void
  /** End of each step, with the target when the step has one. */
  onStepEnd?: (index: number, step: GeStep, target?: T) => Promise<void> | void
}

/**
 * Steps separated by `>>`. `c:` and `t:` click, `pc:` and `pt:` only point,
 * `w:` waits (without a number, `GE_SETTLE_MS`). An unknown prefix searches by
 * text, as the driver always did.
 */
export function parseGeRecipe(recipe: string): GeStep[] {
  return recipe
    .split(">>")
    .map((raw) => raw.trim())
    .filter(Boolean)
    .map((raw): GeStep => {
      const sep = raw.indexOf(":")
      const kind = sep === -1 ? raw : raw.slice(0, sep)
      const arg = sep === -1 ? "" : raw.slice(sep + 1).trim()
      if (kind === "w") return { raw, kind: "wait", ms: Number(arg) || GE_SETTLE_MS }
      if (kind === "c") return { raw, kind: "css", selector: arg }
      if (kind === "pc") return { raw, kind: "css", selector: arg, point: true }
      if (kind === "pt") return { raw, kind: "text", text: arg, point: true }
      return { raw, kind: "text", text: arg }
    })
}

/**
 * The longest a run can take: the initial delay, the declared waits and, for
 * each click, the whole lookup deadline plus the pause after it.
 */
export function geRecipeBudgetMs(recipe: string): number {
  return geStepsBudgetMs(parseGeRecipe(recipe))
}

export function geStepsBudgetMs(steps: GeStep[]): number {
  return steps.reduce(
    (total, step) => total + (step.kind === "wait" ? step.ms : GE_STEP_TIMEOUT_MS + GE_SETTLE_MS),
    GE_START_DELAY_MS,
  )
}

/**
 * Runs the steps in order. Each target is waited for up to
 * `GE_STEP_TIMEOUT_MS`, because portals and modals mount asynchronously. A
 * missing or destructive target ends the run and names the step.
 */
export function runGeRecipe<T>(recipe: string, deps: GeRunnerDeps<T>): Promise<GeResult> {
  return runGeSteps(parseGeRecipe(recipe), deps)
}

export async function runGeSteps<T>(steps: GeStep[], deps: GeRunnerDeps<T>): Promise<GeResult> {
  const now = deps.now ?? Date.now
  for (const [index, step] of steps.entries()) {
    if (deps.isCancelled()) return { status: "cancelled" }
    deps.onStepStart?.(index, step)
    if (step.kind === "wait") {
      await deps.sleep(step.ms)
      await deps.onStepEnd?.(index, step)
      continue
    }
    let target = deps.find(step)
    const deadline = now() + GE_STEP_TIMEOUT_MS
    while (!target && now() < deadline) {
      await deps.sleep(GE_POLL_MS)
      if (deps.isCancelled()) return { status: "cancelled" }
      target = deps.find(step)
    }
    if (!target) return { status: "failed", step: step.raw, reason: "missing" }
    if (deps.approach) {
      if (!step.point && deps.isDestructive(target)) {
        return { status: "failed", step: step.raw, reason: "destructive" }
      }
      await deps.approach(target, step)
      if (deps.isCancelled()) return { status: "cancelled" }
      // The screen may have re-rendered while the cursor travelled: the old
      // node, out of the document, would not answer the click.
      target = deps.find(step) ?? target
    }
    if (!step.point) {
      if (deps.isDestructive(target)) return { status: "failed", step: step.raw, reason: "destructive" }
      if (deps.isCancelled()) return { status: "cancelled" }
      deps.click(target)
    }
    await deps.sleep(GE_SETTLE_MS)
    await deps.onStepEnd?.(index, step, target)
  }
  return { status: "done" }
}
