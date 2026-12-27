import { AuCard, type AuCardProps } from "@/components/ui/AuCard"
import { cn } from "@/lib/utils"

// `.au-card` is declared outside the cascade layers, so utilities cannot change
// its padding, radius or border: the hub's card shape goes inline, once.
const HUB_CARD_STYLE = {
  padding: 0,
  borderRadius: "var(--radius-2xl)",
  borderColor: "var(--border-subtle)",
}

/** The soft card of the Auis pages: a preview on top, a footer under it. */
export function HubCard({ className, style, ...rest }: AuCardProps) {
  return (
    <AuCard
      className={cn("flex flex-col overflow-hidden", className)}
      style={{ ...HUB_CARD_STYLE, ...style }}
      {...rest}
    />
  )
}
