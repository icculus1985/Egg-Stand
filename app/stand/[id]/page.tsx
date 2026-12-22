'use client'

import { Suspense, useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase'

type Stand = {
  id: string
  name: string
  payment_methods: string[] | null
  image_url?: string | null
  is_open?: boolean
}

type Listing = {
  id: string
  title: string
  category: string
  unit: string
  price_cents: number
  quantity_available: number
  image_url?: string | null
  description?: string | null
}

function PublicStandContent() {
  const params = useParams()
  const standId = typeof params?.id === 'string' ? params.id : ''

  const [stand, setStand] = useState<Stand | null>(null)
  const [listings, setListings] = useState<Listing[]>([])
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)

  useEffect(() => {
    if (!standId) return
    const supabase = createClient()

    async function load() {
      setLoading(true)
      const { data: standData, error: standErr } = await supabase
        .from('stands')
        .select('id, name, payment_methods, image_url, is_open')
        .eq('id', standId)
        .single()

      if (standErr || !standData) {
        setNotFound(true)
        setLoading(false)
        return
      }

      setStand(standData)

      const { data: itemsData } = await supabase
        .from('listings')
        .select('id, title, category, unit, price_cents, quantity_available, image_url, description')
        .eq('stand_id', standId)
        .order('created_at', { ascending: false })

      setListings(itemsData ?? [])
      setLoading(false)
    }

    load()
  }, [standId])

  if (loading) {
    return (
      <main className="min-h-screen bg-[#FAF7F2] px-4 py-10 text-center text-sm text-stone-500">
        Loading farm stand...
      </main>
    )
  }

  if (notFound || !stand) {
    return (
      <main className="min-h-screen bg-[#FAF7F2] px-4 py-12">
        <div className="mx-auto max-w-md rounded-2xl border border-amber-900/10 bg-white p-6 text-center shadow-sm">
          <p className="text-lg font-bold text-stone-900">Stand not found</p>
          <p className="mt-1 text-sm text-stone-500">
            This farm stand link may have changed or been removed.
          </p>
          <Link
            href="/"
            className="mt-4 inline-block rounded-xl bg-[#2F5233] px-4 py-2 text-sm font-semibold text-white hover:bg-[#244027]"
          >
            Browse Nearby Stands
          </Link>
        </div>
      </main>
    )
  }

  const isClosed = stand.is_open === false

  return (
    <main className="min-h-screen bg-[#FAF7F2] px-4 py-6">
      <div className="mx-auto max-w-lg space-y-5">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="text-xs font-semibold text-[#2F5233] hover:underline"
          >
            ← All Local Stands
          </Link>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
              isClosed
                ? 'bg-stone-200 text-stone-700'
                : 'bg-emerald-100 text-emerald-800'
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                isClosed ? 'bg-stone-500' : 'bg-emerald-500'
              }`}
            />
            {isClosed ? 'Currently Closed' : 'Open Now'}
          </span>
        </div>

        <div className="overflow-hidden rounded-2xl border border-amber-900/10 bg-white shadow-[0_2px_8px_rgba(45,35,20,0.05)]">
          {stand.image_url && (
            <img
              src={stand.image_url}
              alt={stand.name}
              className="h-48 w-full object-cover"
            />
          )}
          <div className="p-5">
            <h1 className="text-xl font-bold text-stone-900">{stand.name}</h1>
            <p className="mt-1 text-xs text-stone-500">
              Accepts: {(stand.payment_methods ?? ['cash']).join(', ')}
            </p>
          </div>
        </div>

        {isClosed ? (
          <div className="rounded-xl border border-amber-900/10 bg-white p-6 text-center text-sm text-stone-600">
            This stand is currently closed. Check back soon!
          </div>
        ) : listings.length === 0 ? (
          <div className="rounded-xl border border-amber-900/10 bg-white p-6 text-center text-sm text-stone-500">
            No items listed right now.
          </div>
        ) : (
          <div className="space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wide text-stone-500">
              Available Today
            </h2>
            {listings.map((item) => {
              const soldOut = item.quantity_available === 0
              return (
                <div
                  key={item.id}
                  className={`flex gap-3 rounded-xl border border-amber-900/10 bg-white p-3.5 shadow-[0_2px_8px_rgba(45,35,20,0.04)] ${
                    soldOut ? 'opacity-60' : ''
                  }`}
                >
                  {item.image_url && (
                    <img
                      src={item.image_url}
                      alt={item.title}
                      className="h-16 w-16 shrink-0 rounded-lg object-cover"
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-semibold text-stone-900">
                        {item.title}
                      </h3>
                      <span className="shrink-0 font-bold text-[#2F5233]">
                        ${(item.price_cents / 100).toFixed(2)}
                        <span className="text-xs font-normal text-stone-500">
                          /{item.unit}
                        </span>
                      </span>
                    </div>
                    {item.description && (
                      <p className="mt-0.5 text-xs text-stone-600">
                        {item.description}
                      </p>
                    )}
                    <p className="mt-1.5 text-xs font-medium text-stone-500">
                      {soldOut
                        ? 'Sold out'
                        : `${item.quantity_available} ${item.unit} available`}
                    </p>
                  </div>
                </div>
              )
            })}

            <Link
              href="/"
              className="block w-full rounded-xl bg-[#2F5233] py-3 text-center text-sm font-semibold text-white hover:bg-[#244027]"
            >
              Reserve on Egg Stand
            </Link>
          </div>
        )}
      </div>
    </main>
  )
}


export default function PublicStandPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-[#FAF7F2] px-4 py-10 text-center text-sm text-stone-500">
          Loading farm stand...
        </main>
      }
    >
      <PublicStandContent />
    </Suspense>
  )
}
