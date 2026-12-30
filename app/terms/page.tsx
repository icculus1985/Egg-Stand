import Link from 'next/link'

export const metadata = {
  title: 'Terms of Service | Porch N Pasture',
  description: 'Terms of Service and Seller Compliance guidelines for Porch N Pasture.',
}

export default function TermsPage() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-10 text-stone-800">
      <div className="mb-6">
        <Link
          href="/"
          className="text-xs font-semibold text-[#2F5233] hover:underline"
        >
          ← Back to Browse Stands
        </Link>
        <h1 className="mt-3 text-3xl font-bold text-stone-900">
          Terms of Service
        </h1>
        <p className="mt-1 text-xs text-stone-500">
          Last updated: December 29, 2026 · Northern Illinois Pilot
        </p>
      </div>

      <div className="space-y-6 rounded-2xl border border-amber-900/10 bg-white p-6 text-sm leading-relaxed shadow-[0_2px_8px_rgba(45,35,20,0.04)]">
        <section className="space-y-2">
          <h2 className="text-base font-bold text-[#2F5233]">
            1. Platform Role
          </h2>
          <p>
            Porch N Pasture is a local discovery and pickup-reservation platform
            connecting buyers with independent farm stands, homesteaders, and
            small producers. Porch N Pasture does not grow, produce, inspect,
            store, or sell any listed goods, and does not process payments
            between buyers and sellers.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-[#2F5233]">
            2. Reservations &amp; Direct Payment
          </h2>
          <p>
            Reserving an item places a temporary hold so the seller can set it
            aside for pickup. Unclaimed holds expire automatically and return to
            available inventory. All payments (such as cash honor box, Venmo, or
            Zelle) are made directly to the seller at pickup.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-[#2F5233]">
            3. Seller Responsibilities &amp; Illinois Compliance
          </h2>
          <p>
            Sellers are solely responsible for the safety, quality, accurate
            description, labeling, and legality of all products listed on their
            stand. By creating a stand, sellers confirm they comply with all
            applicable state and local regulations—including Illinois Cottage
            Food Operation rules, on-farm egg sales guidelines, and county
            health department requirements where applicable.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-[#2F5233]">
            4. Privacy &amp; Pickup Addresses
          </h2>
          <p>
            To protect seller privacy, exact pickup addresses and pickup
            instructions are not shown on public browse pages and are shared
            only with signed-in buyers who place an active reservation. Buyers
            agree to use pickup addresses solely to collect reserved items and
            to respect each seller&apos;s property and posted pickup hours.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-[#2F5233]">
            5. Limitation of Liability
          </h2>
          <p>
            Because all transactions and pickups occur directly between buyers
            and independent sellers, Porch N Pasture is provided &ldquo;as
            is&rdquo; and is not liable for product quality, inventory
            discrepancies, missed pickups, or disputes between buyers and
            sellers.
          </p>
        </section>

        <section className="space-y-2 border-t border-stone-200 pt-4 text-xs text-stone-500">
          <p>
            Questions about these terms? Reach out to us at{' '}
            <a
              href="mailto:ben@porchnpasture.com"
              className="font-semibold text-[#2F5233] hover:underline"
            >
              ben@porchnpasture.com
            </a>
            .
          </p>
        </section>
      </div>
    </main>
  )
}
