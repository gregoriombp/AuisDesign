import Link from "next/link"
import { AuLogo } from "@/components/ui/AuLogo"
import { Icon } from "@/components/ui/Icon"

const HOME_HREF = "/auis"

const TITLE = "text-base font-medium tracking-heading-tight"

/**
 * Top bar of the Auis pages. On the hub it only names the builder. With
 * `current`, the brand becomes a link back to `/auis` and the trail shows the
 * page you are on.
 *
 * The mark is the builder's own (never the configured brand): this bar is
 * Auis chrome, the same on every project.
 */
export function AuisTopBar({ current }: { current?: string }) {
  const brand = (
    <>
      <span
        aria-hidden="true"
        className="inline-flex size-9 items-center justify-center rounded-full border border-border-subtle bg-bg-raised"
      >
        <AuLogo variant="mark" height={14} />
      </span>
      <span className={TITLE}>Auis Design</span>
    </>
  )

  if (!current) {
    return <div className="flex items-center gap-2.5 text-fg-primary">{brand}</div>
  }

  return (
    <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-2.5">
      <Link
        href={HOME_HREF}
        className="flex shrink-0 items-center gap-2.5 rounded-full text-fg-primary no-underline outline-none transition-opacity duration-200 hover:opacity-70 focus-visible:ring-2 focus-visible:ring-(--ring-focus)"
      >
        {brand}
      </Link>
      <Icon name="chevron_right" size={18} className="shrink-0 text-fg-tertiary" />
      <span aria-current="page" className={`${TITLE} truncate text-fg-secondary`}>
        {current}
      </span>
    </nav>
  )
}
