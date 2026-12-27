/**
 * The Auis symbol on the floating item, in currentColor. The item is the
 * builder's own control, so it wears the builder's mark whatever brand the
 * product has.
 */
export function AuisMark({ height = 14 }: { height?: number }) {
  return (
    <svg
      viewBox="0 0 668 595"
      height={height}
      width={(height * 668) / 595}
      fill="currentColor"
      overflow="visible"
      aria-hidden
      focusable="false"
    >
      <path d="M0 594.671L271.132 50.3576C283.008 26.573 307.248 0 333.831 0C360.413 0 384.654 26.573 396.53 50.3576L667.661 594.671C603.986 469.078 474.716 390.565 333.831 390.565C192.945 390.565 63.6751 469.078 0 594.671Z" />
    </svg>
  )
}
