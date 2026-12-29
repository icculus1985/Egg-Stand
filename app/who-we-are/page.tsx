import Link from 'next/link'

export const metadata = {
  title: 'Who We Are',
  description: 'Meet Ben and Derek, the two northern Illinois neighbors building Porch N Pasture.',
}

export default function WhoWeArePage() {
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
            Our Story
          </p>
          <h1 className="text-3xl font-bold tracking-tight text-stone-900">
            Who We Are
          </h1>
          <p className="text-base leading-relaxed text-stone-600">
            Porch N Pasture started right here in northern Illinois with a simple
            frustration: some of the freshest eggs, honey, and produce around are
            sitting on a neighbor&apos;s porch a few miles away—but unless you
            happen to drive past the hand-painted sign at the right time, you
            never know what&apos;s in stock.
          </p>
        </header>

        <section className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-amber-900/10 bg-white p-6 shadow-[0_2px_8px_rgba(45,35,20,0.04)]">
            <h2 className="text-lg font-semibold text-stone-900">Ben Williams</h2>
            <p className="text-xs font-medium uppercase tracking-wide text-[#2F5233]">
              Co-Founder &bull; Product &amp; Engineering
            </p>
            <p className="mt-3 text-sm leading-relaxed text-stone-600">
              By day, Ben designs industrial automation and mechanical systems.
              By night, he builds the Porch N Pasture platform—focusing on making
              it dead-simple for busy backyard growers to update inventory in
              seconds and for neighbors to reserve before they drive over.
            </p>
          </div>

          <div className="rounded-2xl border border-amber-900/10 bg-white p-6 shadow-[0_2px_8px_rgba(45,35,20,0.04)]">
            <h2 className="text-lg font-semibold text-stone-900">Derek Wallner</h2>
            <p className="text-xs font-medium uppercase tracking-wide text-[#2F5233]">
              Co-Founder &bull; Community &amp; Marketing
            </p>
            <p className="mt-3 text-sm leading-relaxed text-stone-600">
              Derek leads outreach, local partnerships, and getting the word out
              to growers and shoppers across the community. He&apos;s the one
              connecting with local farm stands, farmers markets, and neighbors
              to help Porch N Pasture grow from the ground up.
            </p>
          </div>
        </section>

        <section className="rounded-2xl border border-amber-900/10 bg-white p-6 shadow-[0_2px_8px_rgba(45,35,20,0.04)] space-y-3">
          <h2 className="text-lg font-semibold text-stone-900">
            Built for Neighbors, Not Algorithms
          </h2>
          <p className="text-sm leading-relaxed text-stone-600">
            We&apos;re not a venture-backed delivery app trying to put a
            middleman between you and your food. We&apos;re two local guys
            building a straightforward tool so small stands can spend less time
            answering &ldquo;do you still have eggs?&rdquo; texts and more time
            doing what they love.
          </p>
          <div className="pt-2 flex flex-wrap gap-3">
            <Link
              href="/mission"
              className="rounded-xl bg-[#2F5233] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#244028]"
            >
              Read Our Mission
            </Link>
            <a
              href="mailto:ben@porchnpasture.com"
              className="rounded-xl border border-stone-300 bg-white px-4 py-2 text-sm font-medium text-stone-700 transition hover:bg-stone-50"
            >
              Say Hello
            </a>
          </div>
        </section>
      </div>
    </main>
  )
}
