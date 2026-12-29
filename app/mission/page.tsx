import Link from 'next/link'

export const metadata = {
  title: 'Our Mission',
  description:
    'Strengthening local food systems by connecting local producers, small farms, homesteaders, and their communities.',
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
            The Mission
          </h1>
        </header>

        <section className="space-y-5 rounded-2xl border border-amber-900/10 bg-white p-6 shadow-[0_2px_8px_rgba(45,35,20,0.04)] sm:p-8">
          <p className="text-base font-medium leading-relaxed text-stone-900">
            PorchNPasture&apos;s mission is to strengthen local food systems by
            connecting local producers, small farms, homesteaders, and their
            communities through one easy-to-use platform.
          </p>

          <p className="text-sm leading-relaxed text-stone-600 sm:text-base">
            We aim to simplify the way local products are listed, managed,
            discovered, and purchased, giving sellers the tools to track
            inventory, manage expenses, organize farm activities, and grow their
            operations, while giving buyers a convenient way to discover and
            reserve fresh, locally made and locally grown products.
          </p>

          <p className="text-sm leading-relaxed text-stone-600 sm:text-base">
            We&apos;re building more than a marketplace. We&apos;re building a
            community that supports local producers, encourages
            self-sufficiency, and makes buying and selling locally easier for
            everyone.
          </p>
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
