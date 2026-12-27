import { AuisTopBar } from "@/components/auis/AuisTopBar"
import { CommentsPanel } from "./_components/CommentsPanel"
import { SuggestionsPanel } from "./_components/SuggestionsPanel"
import { MembersPanel } from "./_components/MembersPanel"

type View = "comments" | "suggestions" | "team"

// The page is the comments inbox. Flow suggestions and the team left the page
// as tabs; each still answers at its own address (`?view=suggestions`,
// `?view=team`), which is where the flow-bridge skill and the docs point.
const VIEWS: Record<View, { title: string; lead: string }> = {
  comments: {
    title: "Pending",
    lead: "Review Mode comments waiting on a decision.",
  },
  suggestions: {
    title: "Flow suggestions",
    lead: "Structural edits proposed in the UX Flow editor, waiting on a decision.",
  },
  team: {
    title: "Team",
    lead: "Who signs the comments and who can decide.",
  },
}

export default async function ReviewBridgePage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string | string[] }>
}) {
  const { view: requested } = await searchParams
  const view: View =
    requested === "suggestions" || requested === "team" ? requested : "comments"
  const { title, lead } = VIEWS[view]

  return (
    <main className="min-h-screen bg-bg-muted text-fg-primary dark:bg-bg-canvas">
      <div className="mx-auto max-w-(--content-default) px-5 pt-7 pb-24 md:px-10">
        <AuisTopBar current="Review Bridge" />

        <header className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5 pt-12 pb-9 md:pt-20 md:pb-12">
          <h1 className="display-sm m-0">{title}</h1>
          <p className="body-lg m-0 max-w-105 text-fg-secondary">{lead}</p>
        </header>

        {view === "comments" ? (
          <CommentsPanel />
        ) : view === "suggestions" ? (
          <SuggestionsPanel />
        ) : (
          <MembersPanel />
        )}
      </div>
    </main>
  )
}
