"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ChromeScope } from "@auis/ui/ChromeScope"
import { ReviewAvatar } from "@auis/ui/review/ReviewAvatar"
import { AuthorName } from "@auis/ui/review/PersonHover"
import { BacklogComposer } from "@auis/ui/review/BacklogComposer"
import { ReviewFilterControls } from "@auis/ui/review/ReviewFilterBar"
import { AuButton } from "@/components/ui/AuButton"
import { AuCheckbox } from "@/components/ui/AuCheckbox"
import { AuDropdownMenu, type AuDropdownItem } from "@/components/ui/AuDropdownMenu"
import {
  AuEmpty,
  AuEmptyDescription,
  AuEmptyHeader,
  AuEmptyMedia,
  AuEmptyTitle,
} from "@/components/ui/AuEmpty"
import { AuInput } from "@/components/ui/AuInput"
import { Icon } from "@/components/ui/Icon"
import { useReviewStore } from "@auis/ui/review/store"
import { permalinkPath } from "@auis/ui/review/permalink"
import {
  DEFAULT_REVIEW_FILTERS,
  applyReviewFilters,
  collectAuthorOptions,
  collectPageOptions,
  type ReviewListFilters,
} from "@auis/ui/review/commentFilters"
import type { ReviewComment } from "@auis/core/types"
import { cn } from "@/lib/utils"

// "backlog" = Future ideas — their home is HERE now (they left the drawer).
type Tab = "open" | "in_review" | "backlog" | "archive"

// The order of a comment's cycle: open, in review once an agent resolves it,
// archived once approved. Future ideas sit outside the cycle and come last.
const LANES: { id: Tab; label: string }[] = [
  { id: "open", label: "Open" },
  { id: "in_review", label: "In review" },
  { id: "archive", label: "Archived" },
  { id: "backlog", label: "Future ideas" },
]

const PANEL = "rounded-2xl border border-border-subtle bg-bg-raised p-4 md:p-6"
const META = "text-xs text-fg-secondary"

function pad2(n: number): string {
  return n < 10 ? `0${n}` : String(n)
}

function formatTimestamp(ts: number): string {
  const d = new Date(ts)
  return `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}/${d.getFullYear()}, ${pad2(
    d.getHours()
  )}:${pad2(d.getMinutes())}`
}

function CommentCard({
  comment,
  archived,
  showUrl,
  selectable,
  selected,
  onToggleSelected,
}: {
  comment: ReviewComment
  archived: boolean
  /** Grouped by screen, the URL is already in the group's header. */
  showUrl: boolean
  selectable: boolean
  selected: boolean
  onToggleSelected: () => void
}) {
  const router = useRouter()
  const archiveDirect = useReviewStore((s) => s.archiveDirect)
  const approveComment = useReviewStore((s) => s.approveComment)
  const rejectComment = useReviewStore((s) => s.rejectComment)
  const reopenFromArchive = useReviewStore((s) => s.reopenFromArchive)
  const moveToBacklog = useReviewStore((s) => s.moveToBacklog)
  const restoreFromBacklog = useReviewStore((s) => s.restoreFromBacklog)
  const deleteComment = useReviewStore((s) => s.deleteComment)
  const selectComment = useReviewStore((s) => s.selectComment)
  const setSheetOpen = useReviewStore((s) => s.setSheetOpen)
  const setActive = useReviewStore((s) => s.setActive)
  const sessionRole = useReviewStore((s) => s.sessionRole)
  const sessionEmail = useReviewStore((s) => s.sessionEmail)

  // Hierarchy (UI mirror; the server re-validates): status is admin; delete is
  // admin or owner.
  const isAdmin = sessionRole === "admin"
  const ownComment =
    isAdmin ||
    (!!sessionEmail &&
      comment.authorEmail?.toLowerCase() === sessionEmail.toLowerCase())

  // Opens the comment's screen keeping Review Mode on and the comment
  // highlighted (permalink), through client-side navigation — no reload.
  // The URL alone does not say whether the pin was inside a modal. The trail
  // is already recorded and comes back in the lean projection.
  const place = comment.context?.location?.join(" › ")

  const openOnScreen = () => {
    selectComment(comment.id)
    setActive(true)
    setSheetOpen(true)
    router.push(permalinkPath(comment))
  }

  const isBacklog = comment.status === "backlog"
  const items: AuDropdownItem[] = [
    {
      id: "open",
      label: "Open screen",
      icon: "open_in_new",
      onSelect: openOnScreen,
    },
  ]
  if (isBacklog && ownComment) {
    items.push({
      id: "restore-backlog",
      label: "Take out of the backlog",
      icon: "outbox",
      onSelect: () => void restoreFromBacklog(comment.id),
    })
  }
  if (isAdmin && !isBacklog) {
    if (archived) {
      items.push({
        id: "reopen",
        label: "Reopen",
        icon: "refresh",
        onSelect: () => void reopenFromArchive(comment.id),
      })
    } else if (comment.status === "in_review") {
      items.push(
        {
          id: "approve",
          label: "Approve",
          icon: "check_circle",
          onSelect: () => void approveComment(comment.id),
        },
        {
          id: "reject",
          label: "Reject",
          icon: "undo",
          onSelect: () => void rejectComment(comment.id),
        }
      )
    } else {
      items.push(
        {
          id: "archive",
          label: "Mark as resolved",
          icon: "check_circle",
          onSelect: () => void archiveDirect(comment.id),
        },
        {
          id: "to-backlog",
          label: "Move to future ideas",
          icon: "lightbulb",
          onSelect: () => void moveToBacklog(comment.id),
        }
      )
    }
  }
  if (ownComment) {
    items.push(
      { id: "sep", separator: true },
      {
        id: "delete",
        label: "Delete",
        icon: "delete",
        danger: true,
        onSelect: () => void deleteComment(comment.id),
      }
    )
  }

  // In review, Approve and Reject sit on the row and leave the menu, which
  // does not repeat the command.
  const decideInline =
    isAdmin && !isBacklog && !archived && comment.status === "in_review"
  const menuItems = decideInline
    ? items.filter((item) => item.id !== "approve" && item.id !== "reject")
    : items
  const replyCount = comment.replies?.length ?? 0

  return (
    <article className="flex items-start gap-3 rounded-xl border border-border-subtle bg-bg-raised px-4 py-3.5 transition-colors duration-200 hover:border-border">
      {selectable && (
        <span className="flex h-8 shrink-0 items-center">
          <AuCheckbox checked={selected} onChange={onToggleSelected} label="Select" />
        </span>
      )}
      <ChromeScope>
        <ReviewAvatar
          authorKind={comment.authorKind}
          authorId={comment.authorId}
          authorName={comment.authorName}
          colorToken={comment.authorColorToken}
          size={32}
          className="shrink-0"
        />
      </ChromeScope>
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex min-w-0 flex-col gap-0.5">
          <div className="flex min-w-0 items-center gap-2">
            <ChromeScope>
              <AuthorName
                name={comment.authorName}
                email={comment.authorEmail}
                role={comment.authorRole}
                className="truncate text-sm font-medium text-fg-primary"
              />
            </ChromeScope>
            {comment.authorKind === "agent" && (
              <span className="rounded-xs bg-bg-muted px-1.5 py-0.5 text-2xs leading-none text-fg-secondary">
                Agent
              </span>
            )}
            {comment.visibility === "admins" && (
              <span
                className={cn(META, "inline-flex items-center gap-1")}
                title="Visible to admins only"
              >
                <Icon name="lock" size={12} />
                Private
              </span>
            )}
          </div>
          <span className={cn(META, "tabular-nums")}>
            {formatTimestamp(comment.createdAt)}
          </span>
        </div>
        <p className="m-0 body-sm line-clamp-3 whitespace-pre-wrap text-fg-primary">
          {comment.text}
        </p>
        {comment.resolution?.summary && (
          <div className="flex items-start gap-2 rounded-lg bg-bg-muted px-3 py-2">
            <Icon name="task_alt" size={16} className="mt-0.5 shrink-0 text-fg-secondary" />
            <p className="m-0 text-sm text-fg-secondary">{comment.resolution.summary}</p>
          </div>
        )}
        <div className={cn(META, "flex min-w-0 flex-wrap items-center gap-x-4 gap-y-1")}>
          <button
            type="button"
            onClick={openOnScreen}
            title={`Go to ${comment.url}`}
            className="inline-flex max-w-80 min-w-0 items-center gap-1 rounded-xs text-fg-secondary outline-none hover:text-fg-primary focus-visible:ring-2 focus-visible:ring-(--ring-focus)"
          >
            <Icon name={showUrl ? "link" : "open_in_new"} size={14} className="shrink-0" />
            <span className="truncate">{showUrl ? comment.url : "Open on screen"}</span>
          </button>
          {place && (
            <span className="flex min-w-0 items-center gap-1" title={place}>
              <Icon name="my_location" size={14} className="shrink-0" />
              <span className="max-w-80 truncate">{place}</span>
            </span>
          )}
          {replyCount > 0 && (
            <span className="flex items-center gap-1 tabular-nums">
              <Icon name="chat_bubble" size={14} />
              {replyCount} {replyCount === 1 ? "reply" : "replies"}
            </span>
          )}
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-1.5">
        {decideInline && (
          <>
            <AuButton
              variant="ghost"
              size="sm"
              iconLeft="undo"
              onClick={() => void rejectComment(comment.id)}
            >
              Reject
            </AuButton>
            <AuButton
              variant="secondary"
              size="sm"
              iconLeft="check"
              onClick={() => void approveComment(comment.id)}
            >
              Approve
            </AuButton>
          </>
        )}
        <AuDropdownMenu
          align="end"
          trigger={
            <AuButton variant="ghost" size="sm" iconOnly="more_horiz" aria-label="Actions" />
          }
          items={menuItems}
        />
      </div>
    </article>
  )
}

export function CommentsPanel() {
  const comments = useReviewStore((s) => s.comments)
  const archivedComments = useReviewStore((s) => s.archivedComments)
  const archiveLoaded = useReviewStore((s) => s.archiveLoaded)
  const archiveCursor = useReviewStore((s) => s.archiveCursor)
  const refresh = useReviewStore((s) => s.refreshFromStorage)
  const loadArchivePage = useReviewStore((s) => s.loadArchivePage)
  const approveComment = useReviewStore((s) => s.approveComment)
  const rejectComment = useReviewStore((s) => s.rejectComment)
  const storage = useReviewStore((s) => s.storage)

  React.useEffect(() => {
    void refresh()
    void loadArchivePage(true)
    const unsubscribe = storage.subscribe?.(() => {
      void refresh()
      void loadArchivePage(true)
    })
    return unsubscribe
  }, [refresh, loadArchivePage, storage])

  const [tab, setTab] = React.useState<Tab>("open")
  const [search, setSearch] = React.useState("")
  const [filters, setFilters] = React.useState<ReviewListFilters>(
    DEFAULT_REVIEW_FILTERS
  )
  const [groupByUrl, setGroupByUrl] = React.useState(true)
  const [selectedIds, setSelectedIds] = React.useState<Set<string>>(new Set())
  const [bulkBusy, setBulkBusy] = React.useState(false)
  const sessionRole = useReviewStore((s) => s.sessionRole)
  const isAdmin = sessionRole === "admin"

  React.useEffect(() => {
    setSelectedIds(new Set())
  }, [tab])

  const openCount = comments.filter((c) => c.status === "open").length
  const inReviewCount = comments.filter((c) => c.status === "in_review").length
  const backlogCount = comments.filter((c) => c.status === "backlog").length
  const archivedCount = archivedComments.length

  // The lanes carry the numbers the stat cards used to repeat. The archive
  // loads by pages: while there is a cursor the count covers only the pages
  // loaded so far, and says so with a "+".
  const laneCount: Record<Tab, string | null> = {
    open: openCount > 0 ? String(openCount) : null,
    in_review: inReviewCount > 0 ? String(inReviewCount) : null,
    backlog: backlogCount > 0 ? String(backlogCount) : null,
    archive: !archiveLoaded
      ? null
      : archiveCursor
      ? `${archivedCount}+`
      : archivedCount > 0
      ? String(archivedCount)
      : null,
  }

  const source: ReviewComment[] = React.useMemo(() => {
    if (tab === "open") return comments.filter((c) => c.status === "open")
    if (tab === "in_review") return comments.filter((c) => c.status === "in_review")
    if (tab === "backlog") return comments.filter((c) => c.status === "backlog")
    return archivedComments
  }, [tab, comments, archivedComments])

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return source
    return source.filter(
      (c) =>
        c.text.toLowerCase().includes(q) ||
        c.authorName?.toLowerCase().includes(q) ||
        c.url?.toLowerCase().includes(q) ||
        c.replies?.some((r) => r.text.toLowerCase().includes(q))
    )
  }, [source, search])

  const sorted = React.useMemo(
    () => applyReviewFilters(filtered, filters),
    [filtered, filters]
  )

  // Dropdown options come from the whole universe (active + archived),
  // otherwise the filter itself would hide the alternatives.
  const authorOptions = React.useMemo(
    () => collectAuthorOptions([...comments, ...archivedComments]),
    [comments, archivedComments]
  )
  const pageOptions = React.useMemo(
    () => collectPageOptions([...comments, ...archivedComments]),
    [comments, archivedComments]
  )

  const grouped = React.useMemo(() => {
    if (!groupByUrl) return null
    const map = new Map<string, ReviewComment[]>()
    for (const c of sorted) {
      const arr = map.get(c.url) ?? []
      arr.push(c)
      map.set(c.url, arr)
    }
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]))
  }, [sorted, groupByUrl])

  const selectableTab = tab === "in_review" && isAdmin
  const allSelected =
    sorted.length > 0 && sorted.every((c) => selectedIds.has(c.id))

  const toggleAll = () => {
    setSelectedIds(allSelected ? new Set() : new Set(sorted.map((c) => c.id)))
  }

  const toggleSelected = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const runBulk = async (action: (id: string) => Promise<void>) => {
    setBulkBusy(true)
    try {
      for (const id of Array.from(selectedIds)) await action(id)
      setSelectedIds(new Set())
    } finally {
      setBulkBusy(false)
    }
  }

  const renderList = (items: ReviewComment[]) => (
    <div className="flex flex-col gap-2">
      {items.map((c) => (
        <CommentCard
          key={c.id}
          comment={c}
          archived={tab === "archive"}
          showUrl={!grouped}
          selectable={selectableTab}
          selected={selectedIds.has(c.id)}
          onToggleSelected={() => toggleSelected(c.id)}
        />
      ))}
    </div>
  )

  return (
    <section className={cn(PANEL, "flex flex-col gap-4")}>
      <AuInput
        iconLeft="search"
        placeholder="Search by text, author or screen"
        aria-label="Search comments"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
        <div role="group" aria-label="Comment status" className="flex flex-wrap items-center gap-1">
          {LANES.map((lane) => {
            const active = tab === lane.id
            const count = laneCount[lane.id]
            return (
              <button
                key={lane.id}
                type="button"
                aria-pressed={active}
                onClick={() => setTab(lane.id)}
                className={cn(
                  "inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-(--ring-focus)",
                  active
                    ? "bg-bg-inverse text-fg-on-inverse"
                    : "text-fg-secondary hover:bg-bg-hover hover:text-fg-primary",
                )}
              >
                {lane.label}
                {count &&
                  (lane.id === "in_review" ? (
                    <span className="inline-flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-(--au-amber-100) px-1 text-2xs font-semibold tabular-nums text-(--au-amber-700)">
                      {count}
                    </span>
                  ) : (
                    <span className="text-xs tabular-nums opacity-70">{count}</span>
                  ))}
              </button>
            )
          })}
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <ChromeScope>
            <ReviewFilterControls
              filters={filters}
              onChange={setFilters}
              authors={authorOptions}
              pages={pageOptions}
            />
          </ChromeScope>
          <label className="flex cursor-pointer items-center gap-2 text-sm text-fg-secondary">
            <AuCheckbox checked={groupByUrl} onChange={setGroupByUrl} label="Group by screen" />
            Group by screen
          </label>
          <AuButton
            variant="ghost"
            size="sm"
            iconOnly="refresh"
            aria-label="Refresh"
            title="Refresh"
            onClick={() => {
              void refresh()
              void loadArchivePage(true)
            }}
          />
        </div>
      </div>

      {selectableTab && sorted.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-bg-muted px-4 py-2.5">
          <label className="flex cursor-pointer items-center gap-2.5 text-sm text-fg-secondary">
            <AuCheckbox
              checked={allSelected ? true : selectedIds.size > 0 ? "indeterminate" : false}
              onChange={toggleAll}
              label="Select all"
            />
            <span className="tabular-nums">
              {selectedIds.size > 0 ? `${selectedIds.size} selected` : "Select all"}
            </span>
          </label>
          {selectedIds.size > 0 && (
            <div className="flex items-center gap-2">
              <AuButton
                variant="secondary"
                size="sm"
                iconLeft="undo"
                disabled={bulkBusy}
                onClick={() => void runBulk(rejectComment)}
              >
                Reject selected
              </AuButton>
              <AuButton
                variant="primary"
                size="sm"
                iconLeft="check_circle"
                loading={bulkBusy}
                disabled={bulkBusy}
                onClick={() => void runBulk(approveComment)}
              >
                Approve selected
              </AuButton>
            </div>
          )}
        </div>
      )}

      {/* Compose a future idea — the backlog's home is this page. */}
      {tab === "backlog" && (
        <div className="max-w-xl">
          <ChromeScope>
            <BacklogComposer />
          </ChromeScope>
        </div>
      )}

      {sorted.length === 0 ? (
        <AuEmpty>
          <AuEmptyHeader>
            <AuEmptyMedia variant="icon">
              <Icon name="forum" size={20} />
            </AuEmptyMedia>
            <AuEmptyTitle>
              {tab === "archive" && !archiveLoaded
                ? "Loading archived…"
                : tab === "in_review"
                ? "Nothing waiting for review"
                : tab === "backlog"
                ? "No future ideas yet"
                : tab === "archive"
                ? "Nothing archived yet"
                : comments.length === 0
                ? "No comments yet"
                : "Nothing with these filters"}
            </AuEmptyTitle>
            <AuEmptyDescription>
              {tab === "open" && comments.length === 0
                ? "Turn on Review Mode (⌘⇧Y) on any screen and draw the first comment."
                : tab === "in_review"
                ? "When an agent marks something as resolved, it shows up here for you to approve or reject."
                : tab === "backlog"
                ? "Write down above what is not for now — or move an open comment here."
                : "Try loosening the search."}
            </AuEmptyDescription>
          </AuEmptyHeader>
        </AuEmpty>
      ) : grouped ? (
        <div className="flex flex-col gap-6">
          {grouped.map(([url, items]) => (
            <section key={url} className="flex flex-col gap-2">
              <header className="flex min-w-0 items-center gap-2 px-1">
                <Icon name="web_asset" size={16} className="shrink-0 text-fg-secondary" />
                <Link
                  href={url}
                  className="truncate text-sm font-medium text-fg-primary no-underline transition-opacity duration-200 hover:opacity-70"
                >
                  {url}
                </Link>
                <span className={cn(META, "shrink-0 tabular-nums")}>{items.length}</span>
              </header>
              {renderList(items)}
            </section>
          ))}
        </div>
      ) : (
        renderList(sorted)
      )}

      {tab === "archive" && archiveCursor && (
        <div className="flex justify-center">
          <AuButton
            variant="ghost"
            size="sm"
            iconLeft="expand_more"
            onClick={() => void loadArchivePage(false)}
          >
            Load more archived
          </AuButton>
        </div>
      )}
    </section>
  )
}
