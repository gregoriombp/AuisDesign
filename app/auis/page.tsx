import Link from "next/link"
import { AuCard } from "@/components/ui/AuCard"
import { AuPill } from "@/components/ui/AuPill"
import { AuButton } from "@/components/ui/AuButton"
import { AuLogo } from "@/components/ui/AuLogo"
import { Icon } from "@/components/ui/Icon"
import { AuisTopBar } from "@/components/auis/AuisTopBar"
import { getBrand } from "@/app/auis/_data/brand"
import { findFirstProductPage } from "@/app/auis/_data/product"
import { SCREEN_STATES } from "@/lib/auis-states/registry"
import { cn } from "@/lib/utils"
import { HubCard } from "./_components/HubCard"
import {
  PreviewStage,
  ProjectPreview,
  ToolPreview,
  type ToolPreviewKind,
} from "./_components/HubPreviews"

// The soft gate reads the runtime brand overlay and the product's pages, both
// of which change after build — render on demand, never a stale cache.
export const dynamic = "force-dynamic"

type HubSection = {
  title: string
  description: string
  preview: ToolPreviewKind
  href: string
  /** Takes two columns on large screens. */
  wide?: boolean
}

const screenCount = SCREEN_STATES.length

// Five tools and the project card fill a 3-column grid as 2+1, 1+2, 2+1. The
// two wide cards are the tools whose drawing gains from the room.
const sections: HubSection[] = [
  {
    title: "Review Bridge",
    description: "Comments waiting on a decision",
    preview: "review",
    href: "/auis/review-bridge",
  },
  {
    title: "Styleguide",
    description: "Tokens, foundations and Au* components",
    preview: "styleguide",
    href: "/auis/styleguide",
  },
  {
    title: "UX Flow",
    description: "Navigable flows between pages",
    preview: "flow",
    href: "/auis/ux-flow",
    wide: true,
  },
  {
    title: "State Mode",
    description:
      screenCount === 1
        ? "1 screen, scenario by scenario"
        : `${screenCount} screens, scenario by scenario`,
    preview: "states",
    href: "/auis/states",
    wide: true,
  },
  {
    title: "Import from Figma",
    description: "Figma flows, screen by screen",
    preview: "figma",
    href: "/auis/projects",
  },
]

const ITEM_TITLE = "m-0 text-base leading-tight font-medium tracking-heading"
const SUPPORT = "m-0 text-sm text-fg-secondary"

function ToolTile({ section, index }: { section: HubSection; index: number }) {
  return (
    <HubCard
      className={cn(
        "group transition-shadow duration-200 hover:shadow-md has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-(--ring-focus)",
        section.wide && "lg:col-span-2",
        // With two columns the last card would sit alone in its row.
        index === sections.length - 1 && "md:max-lg:col-span-2",
      )}
    >
      <PreviewStage label={String(index + 1).padStart(2, "0")}>
        <ToolPreview kind={section.preview} wide={section.wide} />
      </PreviewStage>
      <div className="flex items-center justify-between gap-3 py-4.5 pr-5 pl-6">
        <div className="flex min-w-0 flex-col gap-1">
          <h2 className={ITEM_TITLE}>
            <Link
              href={section.href}
              className="text-fg-primary no-underline outline-none after:absolute after:inset-0"
            >
              {section.title}
            </Link>
          </h2>
          <p className={SUPPORT}>{section.description}</p>
        </div>
        <span
          aria-hidden="true"
          className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-bg-muted text-fg-secondary transition-colors duration-200 group-hover:bg-bg-inverse group-hover:text-fg-on-inverse"
        >
          <Icon name="arrow_outward" size={20} />
        </span>
      </div>
    </HubCard>
  )
}

export default async function AuisHub() {
  const brand = await getBrand()
  const firstPage = findFirstProductPage()

  return (
    <main className="min-h-screen bg-bg-muted text-fg-primary dark:bg-bg-canvas">
      <div className="mx-auto max-w-(--content-default) px-5 pt-7 pb-24 md:px-10">
        <AuisTopBar />

        <header className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5 pt-14 pb-10 md:pt-24 md:pb-14">
          <div className="flex flex-col gap-4">
            <p className="m-0 text-xs font-medium text-fg-secondary">
              Product Builder Platform
            </p>
            <h1 className="display-sm m-0 flex items-end gap-3">
              Auis Design
              <Icon name="south_east" size={32} className="mb-2 text-fg-tertiary" />
            </h1>
          </div>
          <p className="body-lg m-0 max-w-105 text-fg-secondary">
            Build pages and flows straight in code, reusing the design system,
            without going through Figma.
          </p>
        </header>

        {!brand.configured && (
          <AuCard
            className="auis-welcome-gate group mb-5 flex items-start gap-4 transition-shadow sm:items-center sm:gap-5 duration-200 hover:shadow-md has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-(--ring-focus)"
            style={{
              borderRadius: "var(--radius-2xl)",
              borderColor: "var(--border-default)",
            }}
          >
            <span className="auis-welcome-gate__icon" aria-hidden="true">
              <Icon name="waving_hand" size={24} fill={1} />
            </span>
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className={ITEM_TITLE}>
                  <Link
                    href="/auis/welcome"
                    className="text-fg-primary no-underline outline-none after:absolute after:inset-0"
                  >
                    Welcome — set up your brand
                  </Link>
                </h2>
                <AuPill variant="draft">Setup</AuPill>
              </div>
              <p className={SUPPORT}>
                Name your project, say what it does, and upload a logo. Then run{" "}
                <code>/auis-setup</code> in your agent to build the design
                system.
              </p>
            </div>
            <span
              aria-hidden="true"
              className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-bg-muted text-fg-secondary transition-colors duration-200 group-hover:bg-bg-inverse group-hover:text-fg-on-inverse"
            >
              <Icon name="arrow_forward" size={20} />
            </span>
          </AuCard>
        )}

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          <HubCard className="md:col-span-2">
            <PreviewStage label="Project" align="end">
              <ProjectPreview brand={brand} />
            </PreviewStage>
            <div className="flex flex-col gap-4 py-4.5 pr-5 pl-6 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex min-w-0 flex-1 items-center gap-3.5">
                <span
                  aria-hidden="true"
                  className="inline-flex size-11 shrink-0 items-center justify-center rounded-lg bg-bg-muted text-fg-primary"
                >
                  <AuLogo variant="mark" height={20} brand={brand} />
                </span>
                <div className="flex min-w-0 flex-col gap-1">
                  <div className="flex items-center gap-2.5">
                    <h2 className={cn(ITEM_TITLE, "truncate")}>{brand.name}</h2>
                    <AuPill variant="live">Active</AuPill>
                  </div>
                  <p className={SUPPORT}>
                    {brand.configured && brand.tagline ? (
                      brand.tagline
                    ) : firstPage ? (
                      <>
                        Opens at <code>{firstPage.href}</code>
                      </>
                    ) : (
                      "No page yet. Create the first one to open it from here."
                    )}
                  </p>
                </div>
              </div>
              <AuButton
                asChild
                variant="primary"
                iconRight="arrow_forward"
                className="shrink-0 max-sm:w-full"
              >
                {firstPage ? (
                  <Link href={firstPage.href}>Open product</Link>
                ) : (
                  <Link href="/auis/product">Create the first page</Link>
                )}
              </AuButton>
            </div>
          </HubCard>
          {sections.map((section, index) => (
            <ToolTile key={section.title} section={section} index={index} />
          ))}
        </div>
      </div>
    </main>
  )
}
