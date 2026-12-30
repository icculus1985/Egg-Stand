'use client'

import { Suspense, useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase'

type Stand = {
  id: string
  name: string
  payment_methods: string[] | null
}

function PosterContent() {
  const params = useParams()
  const standId = typeof params?.id === 'string' ? params.id : ''

  const [stand, setStand] = useState<Stand | null>(null)
  const [loading, setLoading] = useState(true)
  const [standUrl, setStandUrl] = useState('')

  useEffect(() => {
    if (!standId) return
    setStandUrl(`${window.location.origin}/stand/${standId}`)

    const supabase = createClient()
    async function load() {
      const { data } = await supabase
        .from('public_stands')
        .select('id, name, payment_methods')
        .eq('id', standId)
        .single()
      setStand(data ?? null)
      setLoading(false)
    }
    load()
  }, [standId])

  if (loading) {
    return (
      <main className="min-h-screen bg-[#FAF7F2] px-4 py-12 text-center text-sm text-stone-500">
        Loading printable poster...
      </main>
    )
  }

  if (!stand) {
    return (
      <main className="min-h-screen bg-[#FAF7F2] px-4 py-12 text-center">
        <p className="text-base font-semibold text-stone-800">Stand not found</p>
        <Link href="/seller" className="mt-3 inline-block text-sm text-[#2F5233] hover:underline">
          ← Back to Seller Dashboard
        </Link>
      </main>
    )
  }

  const qrSrc = `https://api.qrserver.com/v1/create-qr-code/?size=420x420&margin=12&data=${encodeURIComponent(standUrl)}`

  return (
    <main className="min-h-screen bg-stone-100 px-4 py-6 print:bg-white print:p-0">
      {/* Toolbar hidden when printing */}
      <div className="mx-auto mb-6 flex max-w-xl items-center justify-between rounded-xl border border-stone-200 bg-white px-4 py-3 shadow-sm print:hidden">
        <Link
          href="/seller"
          className="text-xs font-semibold text-stone-600 hover:text-stone-900"
        >
          ← Back to Dashboard
        </Link>
        <button
          type="button"
          onClick={() => window.print()}
          className="rounded-lg bg-[#2F5233] px-4 py-2 text-xs font-semibold text-white hover:bg-[#244027]"
        >
          Print Poster
        </button>
      </div>

      {/* Printable Flyer */}
      <div className="mx-auto flex max-w-xl flex-col items-center rounded-2xl border-2 border-[#2F5233]/20 bg-white px-8 py-12 text-center shadow-md print:max-w-none print:rounded-none print:border-0 print:shadow-none">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#2F5233]">
          Fresh Local Farm Stand
        </p>

        <h1 className="mt-3 text-4xl font-extrabold tracking-tight text-stone-900">
          {stand.name}
        </h1>

        <p className="mt-3 max-w-md text-base text-stone-600">
          Scan with your phone camera to see what&apos;s fresh today and reserve your pickup.
        </p>

        <div className="my-8 rounded-2xl border-4 border-[#2F5233] bg-white p-4">
          {standUrl && (
            <img
              src={qrSrc}
              alt={`QR code for ${stand.name}`}
              className="h-64 w-64 object-contain"
            />
          )}
        </div>

        <p className="text-sm font-semibold text-stone-800">
          Point your camera at the code above
        </p>
        <p className="mt-1 break-all text-xs text-stone-500">
          {standUrl}
        </p>

        <div className="mt-8 w-full border-t border-stone-200 pt-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
            Accepted Payments
          </p>
          <p className="mt-1 text-sm font-medium capitalize text-stone-800">
            {(stand.payment_methods ?? ['cash']).join(' · ')}
          </p>
        </div>
      </div>
    </main>
  )
}

export default function StandPosterPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-[#FAF7F2] px-4 py-12 text-center text-sm text-stone-500">
          Loading printable poster...
        </main>
      }
    >
      <PosterContent />
    </Suspense>
  )
}
