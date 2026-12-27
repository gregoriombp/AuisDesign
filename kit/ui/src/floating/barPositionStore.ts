"use client"

import { create } from "zustand"
import {
  DEFAULT_BAR_OFFSET,
  loadBarOffset,
  saveBarOffset,
  type BarOffset,
} from "./barPosition"

/**
 * The shared position of the Auis floating item. The collapsed item and the
 * bars of the other modes mount in different places of the tree and read the
 * same position, so the bar that opens appears where the item was. The first
 * render uses the default, the same as the server's HTML; `load` reads the
 * saved value after mounting.
 */
type BarPositionState = {
  offset: BarOffset
  loaded: boolean
  load: () => void
  setOffset: (offset: BarOffset) => void
  /** Writes the current position to the browser. */
  persist: () => void
}

export const useBarPositionStore = create<BarPositionState>((set, get) => ({
  offset: DEFAULT_BAR_OFFSET,
  loaded: false,
  load: () => {
    if (get().loaded) return
    set({ offset: loadBarOffset() ?? DEFAULT_BAR_OFFSET, loaded: true })
  },
  setOffset: (offset) => set({ offset }),
  persist: () => saveBarOffset(get().offset),
}))
