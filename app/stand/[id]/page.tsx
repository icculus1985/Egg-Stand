'use client'

import { Suspense, useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { formatUpdatedAgo } from '@/lib/timeAgo'
import { createClient } from '@/lib/supabase'
import StandWaitlistForm from '@/components/StandWaitlistForm'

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
  updated_at?: string | null
}

type ReservationConfirmation = {
  reservation_id: string
  stand_name: string
  exact_address: string
  pickup_instructions: string
  payment_methods: string[]
  venmo_handle: string | null
  expires_at: string
  quantity: number
  item_title: string
}

function PublicStandContent() {
  const params = useParams()
  const standId = typeof params?.id === 'string' ? params.id : ''

  const [stand, setStand] = useState<Stand | null>(null)
  const [listings, setListings] = useState<Listing[]>([])
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)

  const [quantities, setQuantities] = useState<Record<string, number>>({})
  const [reservingId, setReservingId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [confirmation, setConfirmation] = useState<ReservationConfirmation | null>(null)

  async function loadStandAndListings() {
    if (!standId) return
    setLoading(true)
    const supabase = createClient()

    const { data: standData, error: standErr } = await supabase
      .from('public_stands')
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
      .select('id, title, category, unit, price_cents, quantity_available, image_url, description, updated_at')
      .eq('stand_id', standId)
      .order('updated_at', { ascending: false })

    setListings(itemsData ?? [])
    setLoading(false)
  }

  useEffect(() => {
    loadStandAndListings()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [standId])

  function setItemQty(listingId: string, nextQty: number, maxQty: number) {
    const clamped = Math.max(1, Math.min(nextQty, Math.max(maxQty, 1)))
    setQuantities((prev) => ({ ...prev, [listingId]: clamped }))
  }

  async function handleReserve(item: Listing, quantity: number) {
    setReservingId(item.id)
    setError(null)
    const supabase = createClient()
    const { data: authData } = await supabase.auth.getUser()
    if (!authData?.user) {
      setError('Please sign in on the home page to reserve items from this stand.')
      setReservingId(null)
      return
    }

    const { data, error: rpcErr } = await supabase.rpc('reserve_listing', {
      p_listing_id: item.id,
      p_quantity: quantity,
    })

    if (rpcErr) {
      setError(rpcErr.message)
    } else if (data) {
      const row = Array.isArray(data) ? data[0] : data
      if (row) {
        setConfirmation({
          ...row,
          quantity,
          item_title: item.title,
        })
      }
      await loadStandAndListings()
    }
    setReservingId(null)
  }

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

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {confirmation && (
          <section className="space-y-2 rounded-2xl border-2 border-[#2F5233]/40 bg-[#F2F7F2] p-4 shadow-sm">
            <div className="flex items-start justify-between">
              <h2 className="text-lg font-bold text-emerald-900">Reserved!</h2>
              <button
                type="button"
                onClick={() => setConfirmation(null)}
                className="text-xs font-medium text-[#2F5233] underline"
              >
                Dismiss
              </button>
            </div>
            <p className="text-sm text-stone-800">
              <strong>{confirmation.quantity}×</strong> {confirmation.item_title} at{' '}
              <strong>{confirmation.stand_name}</strong>
            </p>
            <p className="text-sm text-stone-800">
              <strong>Pickup address:</strong> {confirmation.exact_address}
            </p>
            <p className="text-sm text-stone-700">
              <strong>Instructions:</strong> {confirmation.pickup_instructions}
            </p>
            <p className="text-xs text-stone-600">
              Payment: {(confirmation.payment_methods ?? ['cash']).join(', ')}
              {confirmation.venmo_handle ? ` · Venmo ${confirmation.venmo_handle}` : ''}
            </p>
            <p className="text-xs text-stone-500">
              Hold expires: {new Date(confirmation.expires_at).toLocaleTimeString()}
            </p>
          </section>
        )}

        {isClosed ? (
          <div className="space-y-4">
            <div className="rounded-xl border border-amber-900/10 bg-white p-6 text-center text-sm text-stone-600">
              This stand is currently closed. Check back soon!
            </div>
            <StandWaitlistForm standId={stand.id} standName={stand.name} />
          </div>
        ) : listings.length === 0 ? (
          <div className="space-y-4">
            <div className="rounded-xl border border-amber-900/10 bg-white p-6 text-center text-sm text-stone-500">
              No items listed right now.
            </div>
            <StandWaitlistForm standId={stand.id} standName={stand.name} />
          </div>
        ) : (
          <div className="space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wide text-stone-500">
              Available Today
            </h2>
            {listings.map((item) => {
              const soldOut = item.quantity_available === 0
              const selectedQty = Math.min(
                quantities[item.id] ?? 1,
                Math.max(item.quantity_available, 1)
              )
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
                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-medium text-stone-500">
                        {soldOut
                          ? 'Sold out'
                          : `${item.quantity_available} ${item.unit} available`}
                        {formatUpdatedAgo(item.updated_at) && (
                          <span className="font-normal text-stone-400">
                            {' '}· {formatUpdatedAgo(item.updated_at)}
                          </span>
                        )}
                      </span>

                      <div className="flex items-center gap-2">
                        {!soldOut && item.quantity_available > 1 && (
                          <div className="flex items-center rounded-lg border border-stone-300">
                            <button
                              type="button"
                              onClick={() =>
                                setItemQty(item.id, selectedQty - 1, item.quantity_available)
                              }
                              className="px-2 py-1 text-xs font-bold text-stone-700 hover:bg-stone-100"
                            >
                              -
                            </button>
                            <span className="px-2 text-xs font-semibold text-stone-900">
                              {selectedQty}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setItemQty(item.id, selectedQty + 1, item.quantity_available)
                              }
                              className="px-2 py-1 text-xs font-bold text-stone-700 hover:bg-stone-100"
                            >
                              +
                            </button>
                          </div>
                        )}
                        <button
                          type="button"
                          onClick={() => handleReserve(item, selectedQty)}
                          disabled={soldOut || reservingId === item.id}
                          className="rounded-xl bg-[#2F5233] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#244027] active:scale-95 disabled:bg-stone-300 disabled:text-stone-500"
                        >
                          {reservingId === item.id
                            ? 'Holding...'
                            : soldOut
                              ? 'Sold Out'
                              : `Reserve ${selectedQty}`}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )
            })}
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
