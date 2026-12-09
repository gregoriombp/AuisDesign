"use client"

import * as React from "react"

const subscribe = () => () => undefined
const onClient = () => /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent)
const onServer = () => true

/**
 * `true` on an Apple device, where the shortcut key is ⌘. The server does not
 * know the system of whoever opens the page, so the first read is `true` and
 * the real value arrives after hydration.
 */
export function useApplePlatform(): boolean {
  return React.useSyncExternalStore(subscribe, onClient, onServer)
}
