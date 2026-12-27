"use client"

import { ChromeScope } from "@auis/ui/ChromeScope"
import { FloatingHandle } from "@auis/ui/floating/FloatingFrame"

/**
 * The surface of the Edit and State bars: translucent, with the page blurred
 * behind it. The same recipe as the Review bar (`FLOATING_SURFACE` in
 * `@auis/ui`), written with the app's tokens because these two bars are drawn
 * outside the chrome's scope.
 */
export const AUIS_BAR_SURFACE =
  "bg-(--bg-raised)/40 backdrop-blur-md ring-1 ring-(--border-subtle) shadow-lg"

/**
 * The six-dot handle that moves the floating item, for a bar drawn by the app.
 * The handle is a piece of the chrome, so it sits in its own scope; the scope
 * draws nothing and the bar's layout sees through it.
 */
export function AuisBarHandle() {
  return (
    <ChromeScope as="span">
      <FloatingHandle />
    </ChromeScope>
  )
}
