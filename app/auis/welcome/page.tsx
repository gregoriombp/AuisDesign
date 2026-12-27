import type { Metadata } from "next"
import { getBrand } from "@/app/auis/_data/brand"
import { AuisTopBar } from "@/components/auis/AuisTopBar"
import { WelcomeForm } from "./_components/WelcomeForm"

export const metadata: Metadata = {
  title: "Welcome",
  description: "Set up your brand to start building your design system.",
}

// Reads the runtime brand overlay to prefill an already-configured brand —
// render on demand so it reflects the current file, not a build-time snapshot.
export const dynamic = "force-dynamic"

export default async function AuisWelcome() {
  const brand = await getBrand()

  return (
    <main className="min-h-screen bg-bg-muted text-fg-primary dark:bg-bg-canvas">
      <div className="mx-auto max-w-(--content-default) px-5 pt-7 pb-24 md:px-10">
        <AuisTopBar current="Setup" />

        <header className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5 pt-12 pb-9 md:pt-20 md:pb-12">
          <h1 className="display-sm m-0">Set up your brand</h1>
          <p className="body-lg m-0 max-w-105 text-fg-secondary">
            Three things get your builder started: what your project is called,
            what it does, and the logo it wears. You can change all of them later.
          </p>
        </header>

        <WelcomeForm initialBrand={brand} />
      </div>
    </main>
  )
}
