import Link from 'next/link'

export const metadata = {
  title: 'Our Mission',
  description: 'Connecting neighbors directly with fresh, local farm stands—no middlemen, no wasted trips.',
}

export default function MissionPage() {
  return (
    <main className="min-h-screen bg-[#FAF7F2] px-4 py-10 text-stone-800">
      <div className="mx-auto max-w-2xl space-y-8">
        <Link
          href="/"
          className="inline-flex items-center text-sm font-medium text-[#2F5233] hover:underline"
        >
          &larr; Back to Stands
        </Link>

        <header className="space-y-3">
          <p className="text-xs font-bold uppercase tracking-wider text-[#2F5233]">
            Why We Exist
          </p>
          <h1 className="text-3xl font-bold tracking-tight text-stone-900">
            Our Mission
          </h1>
          <p className="text-lg font-medium leading-relaxed text-stone-700">
            To make buying directly from neighborhood farm stands as easy as
            checking your phone—keeping food fresh, money local, and communities
            connected.
          </p>
        </header>

        <section className="space-y-4">
          <div className="rounded-2xl border border-amber-900/10 bg-white p-6 shadow-[0_2px_8px_rgba(45,35,20,0.04)]">
            <h2 className="text-base font-semibold text-stone-900">
              1. Zero Middlemen
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-stone-600">
              When you reserve a dozen eggs, a jar of honey, or fresh garden
              produce on Porch N Pasture, you&apos;re buying straight from the
              person who raised or grew it.
            </p>
          </div>

          <div className="rounded-2xl border border-amber-900/10 bg-white p-6 shadow-[0_2px_8px_rgba(45,35,20,0.04)]">
            <h2 className="text-base font-semibold text-stone-900">
              2. No More Wasted Drives
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-stone-600">
              Real-time stand inventory and instant reservations mean shoppers
              know what&apos;s actually available before they get in the car, and
              sellers don&apos;t have to juggle endless messages.
            </p>
          </div>

          <div className="rounded-2xl border border-amber-900/10 bg-white p-6 shadow-[0_2px_8px_rgba(45,35,20,0.04)]">
            <h2 className="text-base font-semibold text-stone-900">
              3. Privacy &amp; Trust First
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-stone-600">
              Farm stands are often right at someone&apos;s home. We only show a
              general neighborhood area on the map and share the exact pickup
              address once a neighbor places a reservation.
            </p>
          </div>
        </section>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <Link
            href="/who-we-are"
            className="rounded-xl border border-stone-300 bg-white px-4 py-2 text-sm font-medium text-stone-700 transition hover:bg-stone-50"
          >
            Meet the Founders
          </Link>
          <Link
            href="/seller"
            className="rounded-xl bg-[#2F5233] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#244028]"
          >
            List Your Stand
          </Link>
        </div>
      </div>
    </main>
  )
}
