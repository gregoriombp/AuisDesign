"use client"

import { create } from "zustand"

/**
 * "Hide until refresh": takes the collapsed floating item off the screen until
 * the next page load. It lives in memory only, on purpose: reloading is how it
 * comes back. Cmd+Shift+Y still opens Review while hidden.
 */
type ChromeDismissState = {
  dismissed: boolean
  dismiss: () => void
}

export const useChromeDismissStore = create<ChromeDismissState>((set) => ({
  dismissed: false,
  dismiss: () => set({ dismissed: true }),
}))
