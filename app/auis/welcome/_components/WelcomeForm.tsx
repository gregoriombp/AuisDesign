"use client"

import * as React from "react"
import Link from "next/link"
import { AuButton } from "@/components/ui/AuButton"
import { AuInput, AuField } from "@/components/ui/AuInput"
import { AuAlert } from "@/components/ui/AuAlert"
import { AuLogo } from "@/components/ui/AuLogo"
import { AuToastProvider, useToast } from "@/components/ui/AuToast"
import { Icon } from "@/components/ui/Icon"
import type { Brand } from "@/app/auis/_data/brand"
import { HubCard } from "@/app/auis/_components/HubCard"
import { PreviewStage, ProjectPreview } from "@/app/auis/_components/HubPreviews"

const ACCEPT = "image/svg+xml,image/png,image/jpeg,image/webp"
const MAX_LOGO_BYTES = 2 * 1024 * 1024
const SETUP_COMMAND = "/auis-setup"

const PANEL =
  "flex flex-col gap-5 rounded-2xl border border-border-subtle bg-bg-raised p-5 md:p-7"
const STEP = "m-0 text-xs font-medium text-fg-secondary"
const PANEL_TITLE = "m-0 text-xl leading-tight font-medium tracking-heading"
const SUPPORT = "m-0 text-sm text-fg-secondary"

export function WelcomeForm({ initialBrand }: { initialBrand: Brand }) {
  return (
    <AuToastProvider>
      <WelcomeFormInner initialBrand={initialBrand} />
    </AuToastProvider>
  )
}

function WelcomeFormInner({ initialBrand }: { initialBrand: Brand }) {
  const { push } = useToast()
  const [name, setName] = React.useState(
    initialBrand.configured ? initialBrand.name : "",
  )
  const [tagline, setTagline] = React.useState(initialBrand.tagline)
  const [logo, setLogo] = React.useState<File | null>(null)
  const [preview, setPreview] = React.useState<string | null>(
    initialBrand.configured ? initialBrand.logo : null,
  )
  const [error, setError] = React.useState<string | null>(null)
  const [submitting, setSubmitting] = React.useState(false)
  const [saved, setSaved] = React.useState<Brand | null>(null)
  const [copied, setCopied] = React.useState(false)
  const fileInputRef = React.useRef<HTMLInputElement | null>(null)

  // Revoke the object URL we created for the preview when it changes/unmounts.
  React.useEffect(() => {
    if (!logo) return
    const url = URL.createObjectURL(logo)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [logo])

  function onPickFile(e: React.ChangeEvent<HTMLInputElement>) {
    setError(null)
    const file = e.target.files?.[0] ?? null
    if (!file) {
      setLogo(null)
      return
    }
    if (!ACCEPT.split(",").includes(file.type)) {
      setError("That file type is not supported. Choose an SVG, PNG, JPEG or WebP image.")
      setLogo(null)
      return
    }
    if (file.size > MAX_LOGO_BYTES) {
      setError("The logo is over 2 MB. Compress it or pick a smaller file.")
      setLogo(null)
      return
    }
    setLogo(file)
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    if (!name.trim()) {
      setError("Project name is required.")
      return
    }
    if (!logo) {
      setError("Choose a logo image to upload.")
      return
    }
    setSubmitting(true)
    try {
      const body = new FormData()
      body.set("name", name.trim())
      body.set("tagline", tagline.trim())
      body.set("logo", logo)
      const res = await fetch("/api/setup", { method: "POST", body })
      const data = (await res.json()) as { ok?: boolean; brand?: Brand; error?: string }
      if (!res.ok || !data.ok || !data.brand) {
        setError(data.error ?? "Setup failed. Try again.")
        return
      }
      setSaved(data.brand)
      push({ title: "Brand saved", variant: "success" })
    } catch {
      setError("Setup failed to reach the server. Check that the app is running and try again.")
    } finally {
      setSubmitting(false)
    }
  }

  async function copyCommand() {
    try {
      await navigator.clipboard.writeText(SETUP_COMMAND)
      setCopied(true)
      push({ title: "Command copied", variant: "info" })
      setTimeout(() => setCopied(false), 1500)
    } catch {
      // clipboard blocked — the command is visible on screen to copy by hand
    }
  }

  // What the hub will show: the values as typed, or the brand already saved.
  const shown: Brand = {
    name: (saved?.name ?? name.trim()) || "Your project",
    tagline: saved?.tagline ?? tagline.trim(),
    logo: preview ?? initialBrand.logo,
    configured: preview !== null,
  }

  return (
    <div className="grid items-start gap-5 lg:grid-cols-2">
      {saved ? (
        <section className={PANEL} aria-labelledby="setup-step">
          <header className="flex flex-col gap-1.5">
            <p className={STEP}>Step 2 of 2</p>
            <h2 id="setup-step" className={PANEL_TITLE}>
              Build your design system
            </h2>
          </header>

          <div className="flex items-center gap-3">
            <span className="auis-welcome-check" aria-hidden="true">
              <Icon name="check_circle" size={22} fill={1} />
            </span>
            <div className="flex min-w-0 flex-col gap-0.5">
              <p className="m-0 text-base font-medium text-fg-primary">
                Your brand is saved
              </p>
              <p className={`${SUPPORT} truncate`}>
                {saved.name}
                {saved.tagline ? `, ${saved.tagline}` : ""}
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <p className={SUPPORT}>Now run this in your agent:</p>
            <div className="auis-welcome-command">
              <code className="auis-welcome-command__text">{SETUP_COMMAND}</code>
              <AuButton
                type="button"
                variant="secondary"
                size="sm"
                iconLeft={copied ? "check" : "content_copy"}
                onClick={copyCommand}
              >
                {copied ? "Copied" : "Copy"}
              </AuButton>
            </div>
            <p className="m-0 text-xs leading-relaxed text-fg-secondary">
              It runs brand → foundation → voice: seeds your brand, extracts your
              design tokens, then bootstraps your product voice.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <AuButton asChild variant="primary" iconRight="arrow_forward">
              <Link href="/auis">Go to the hub</Link>
            </AuButton>
            <AuButton type="button" variant="ghost" onClick={() => setSaved(null)}>
              Edit brand
            </AuButton>
          </div>
        </section>
      ) : (
        <section className={PANEL} aria-labelledby="setup-step">
          <header className="flex flex-col gap-1.5">
            <p className={STEP}>Step 1 of 2</p>
            <h2 id="setup-step" className={PANEL_TITLE}>
              Your brand
            </h2>
          </header>

          <form onSubmit={onSubmit} className="flex flex-col gap-4">
            {error && <AuAlert variant="danger">{error}</AuAlert>}

            <AuField variant="framed" label="Project name" htmlFor="brand-name">
              <AuInput
                id="brand-name"
                placeholder="Acme"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </AuField>

            <AuField
              variant="framed"
              label="What is your product"
              htmlFor="brand-tagline"
              helper="One line. The promise, in your own words."
            >
              <AuInput
                id="brand-tagline"
                placeholder="Invoicing that runs itself"
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
              />
            </AuField>

            <div className="flex flex-col gap-2">
              <span className="au-field__label">Logo</span>
              <div className="auis-welcome-upload">
                <span className="auis-welcome-upload__preview">
                  {preview ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={preview} alt="" className="auis-welcome-upload__img" />
                  ) : (
                    <Icon name="image" size={22} className="text-fg-tertiary" />
                  )}
                </span>
                <div className="flex min-w-0 flex-col gap-1.5">
                  <AuButton
                    type="button"
                    variant="secondary"
                    size="sm"
                    iconLeft="upload"
                    className="self-start"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    {logo ? "Change logo" : "Choose logo"}
                  </AuButton>
                  <span className="truncate text-xs text-fg-secondary">
                    {logo ? logo.name : "SVG, PNG, JPEG or WebP, up to 2 MB"}
                  </span>
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept={ACCEPT}
                  onChange={onPickFile}
                  className="sr-only"
                  tabIndex={-1}
                  aria-label="Logo file"
                />
              </div>
            </div>

            <AuButton
              type="submit"
              variant="primary"
              iconRight={submitting ? undefined : "arrow_forward"}
              loading={submitting}
              disabled={submitting}
              className="mt-2 self-start max-sm:w-full"
            >
              {submitting ? "Saving…" : "Save brand"}
            </AuButton>
          </form>
        </section>
      )}

      <figure className="m-0 flex flex-col gap-3">
        <HubCard>
          <PreviewStage label="Preview" align="end">
            <ProjectPreview brand={shown} />
          </PreviewStage>
          <div className="flex items-center gap-3.5 py-4.5 pr-5 pl-6">
            <span
              aria-hidden="true"
              className="inline-flex size-11 shrink-0 items-center justify-center rounded-lg bg-bg-muted text-fg-primary"
            >
              <AuLogo variant="mark" height={20} brand={shown} />
            </span>
            <div className="flex min-w-0 flex-col gap-1">
              <p className="m-0 truncate text-base leading-tight font-medium tracking-heading">
                {shown.name}
              </p>
              <p className={`${SUPPORT} truncate`}>
                {shown.tagline || "What your product does, in one line"}
              </p>
            </div>
          </div>
        </HubCard>
        <figcaption className="px-1 text-xs text-fg-secondary">
          How your project shows on the hub. It follows what you type.
        </figcaption>
      </figure>
    </div>
  )
}
