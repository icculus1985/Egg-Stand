'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { formatUpdatedAgo } from '@/lib/timeAgo'
import dynamic from 'next/dynamic'
import { createClient } from '@/lib/supabase'
import AuthBar from '@/components/AuthBar'
import { getCategoryMeta } from '@/lib/categories'
import MyActiveHolds from '@/components/MyActiveHolds'
import RadiusSearchBar, { type RadiusSearchState } from '@/components/RadiusSearchBar'

const NearbyStandsMap = dynamic(() => import('@/components/NearbyStandsMap'), {
  ssr: false,
  loading: () => (
    <div className="flex h-64 items-center justify-center rounded-xl border border-amber-900/10 bg-white shadow-[0_2px_8px_rgba(45,35,20,0.04)] text-sm text-stone-400">
      Loading map...
    </div>
  ),
})

type Listing = {
  id: string
  stand_id: string
  title: string
  category: string
  unit: string
  price_cents: number
  quantity_available: number
  image_url?: string | null
  updated_at?: string | null
}

type Confirmation = {
  reservation_id: string
  item_title: string
  quantity: number
  unit: string
  total_price_cents: number
  expires_at: string
  stand_name: string
  exact_address: string
  pickup_instructions: string | null
  payment_methods: string[]
  venmo_handle: string | null
}

const CATEGORIES = [
  { value: 'all', label: 'All' },
  { value: 'eggs', label: 'Eggs' },
  { value: 'baked_goods', label: 'Baked Goods' },
  { value: 'produce', label: 'Produce' },
  { value: 'honey', label: 'Honey' },
  { value: 'pantry', label: 'Pantry Goods' },
  { value: 'meat', label: 'Meat' },
]

export default function Home() {
  const [listings, setListings] = useState<Listing[]>([])
  const [selectedCategory, setSelectedCategory] = useState('all')
  const [radiusState, setRadiusState] = useState<RadiusSearchState | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [reservingId, setReservingId] = useState<string | null>(null)
  const [quantities, setQuantities] = useState<Record<string, number>>({})
  const [standsMap, setStandsMap] = useState<Record<string, { name: string; image_url?: string | null; is_open?: boolean; payment_methods?: string[] | null }>>({})
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null)
  const [holdsRefreshKey, setHoldsRefreshKey] = useState(0)
  const [availableCategories, setAvailableCategories] = useState<string[]>([])

  useEffect(() => {
    if (selectedCategory === "all") {
      setAvailableCategories(Array.from(new Set(listings.map((item) => item.category))))
    }
  }, [listings, selectedCategory])

  const visibleCategories = CATEGORIES.filter(
    (c) =>
      c.value === "all" ||
      c.value === selectedCategory ||
      availableCategories.includes(c.value) ||
      listings.some((item) => item.category === c.value)
  )

  async function loadListings() {
    const supabase = createClient()
    const { data, error } = await supabase
      .from('listings')
      .select('id, stand_id, title, category, unit, price_cents, quantity_available, image_url, updated_at')
      .eq('is_active', true)
      .order('title')

    if (error) setError(error.message)
    else setListings(data ?? [])
    setLoading(false)
  }

  useEffect(() => {
    loadListings()
    const supabase = createClient()
    const channel = supabase
      .channel('buyer-listings-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'listings' }, loadListings)
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [])

  useEffect(() => {
    const supabase = createClient()
    supabase
      .from("public_stands")
      .select("id, name, image_url, is_open, payment_methods")
      .then(({ data }) => {
        if (!data) return
        const map: Record<string, { name: string; image_url?: string | null; is_open?: boolean; payment_methods?: string[] | null }> = {}
        for (const s of data) {
          map[s.id] = { name: s.name, image_url: s.image_url, is_open: s.is_open, payment_methods: s.payment_methods }
        }
        setStandsMap(map)
      })
  }, [])

  function setItemQty(listingId: string, nextQty: number, maxQty: number) {
    const clamped = Math.max(1, Math.min(nextQty, Math.max(maxQty, 1)))
    setQuantities((prev) => ({ ...prev, [listingId]: clamped }))
  }

  async function handleReserve(listingId: string, quantity: number) {
    setReservingId(listingId)
    setError(null)
    const supabase = createClient()
    const { data, error } = await supabase.rpc('reserve_listing', {
      p_listing_id: listingId,
      p_quantity: quantity,
    })

    if (error) setError(error.message)
    else {
      setConfirmation(data as Confirmation)
      setHoldsRefreshKey((k) => k + 1)
      setQuantities((prev) => ({ ...prev, [listingId]: 1 }))
      await loadListings()
    }
    setReservingId(null)
  }

  const nearbyMap = radiusState
    ? new Map(radiusState.stands.map((s) => [s.id, s]))
    : null

  const filteredListings = listings
    .filter((item) =>
      selectedCategory === 'all' ? true : item.category === selectedCategory
    )
    .filter((item) => (nearbyMap ? nearbyMap.has(item.stand_id) : true))
    .sort((a, b) => {
      if (!nearbyMap) return 0
      const distA = nearbyMap.get(a.stand_id)?.distance_miles ?? Infinity
      const distB = nearbyMap.get(b.stand_id)?.distance_miles ?? Infinity
      return distA - distB
    })

  return (
    <main className="min-h-screen bg-[#FAF7F2] p-4 text-stone-900">
      <div className="mx-auto max-w-md space-y-4">
        <header className="flex items-center justify-between pt-2">
          <div>
            <h1 className="text-2xl font-bold">Porch N Pasture</h1>
            <p className="text-sm text-stone-500">Farm-stand goods from down the road.</p>
          </div>
          <Link
            href="/seller"
            className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm font-medium text-stone-700 hover:bg-stone-100"
          >
            Seller View →
          </Link>
        </header>

        <AuthBar />

        <MyActiveHolds refreshKey={holdsRefreshKey} onCancelled={loadListings} />

        <RadiusSearchBar onResults={setRadiusState} />

        {radiusState && (
          <NearbyStandsMap
            center={radiusState.center}
            radiusMiles={radiusState.radiusMiles}
            stands={radiusState.stands}
          />
        )}

        <div className="flex gap-2 overflow-x-auto pb-1">
          {visibleCategories.map((cat) => (
            <button
              key={cat.value}
              onClick={() => setSelectedCategory(cat.value)}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-sm font-medium ${
                selectedCategory === cat.value
                  ? 'bg-[#2F5233] hover:bg-[#244027] text-white'
                  : 'border border-stone-300 bg-white text-stone-700 hover:bg-stone-100'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {confirmation && (
          <section className="space-y-2 rounded-2xl border-2 border-[#2F5233]/40 bg-[#F2F7F2] p-4 shadow-sm">
            <div className="flex items-start justify-between">
              <h2 className="text-lg font-bold text-emerald-900">Reserved!</h2>
              <button
                onClick={() => setConfirmation(null)}
                className="text-xs font-medium text-[#2F5233] underline"
              >
                Dismiss
              </button>
            </div>
            <p className="text-sm text-emerald-900">
              Holding <strong>{confirmation.quantity} {confirmation.unit}</strong> of{' '}
              <strong>{confirmation.item_title}</strong> ($
              {(confirmation.total_price_cents / 100).toFixed(2)}) at{' '}
              <strong>{confirmation.stand_name}</strong>.
            </p>
            <div className="space-y-1 rounded-xl border border-emerald-200 bg-white p-3 text-sm">
              <p><span className="font-semibold">Pickup Address:</span> {confirmation.exact_address}</p>
              {confirmation.pickup_instructions && (
                <p><span className="font-semibold">Instructions:</span> {confirmation.pickup_instructions}</p>
              )}
              <p>
                <span className="font-semibold">Payment:</span> {confirmation.payment_methods.join(', ')}
                {confirmation.venmo_handle ? ` (${confirmation.venmo_handle})` : ''}
              </p>
              <p className="pt-1 text-xs text-stone-500">
                Hold expires at{' '}
                {new Date(confirmation.expires_at).toLocaleTimeString([], {
                  hour: 'numeric',
                  minute: '2-digit',
                })}
              </p>
            </div>
          </section>
        )}

        {loading && <p className="text-stone-500">Checking stands...</p>}

        {error && (
          <div className="rounded-lg bg-red-100 p-4 text-sm text-red-800">
            <strong>Error:</strong> {error}
          </div>
        )}

        {!loading && filteredListings.length === 0 && (
          <div className="rounded-xl border border-dashed border-stone-300 bg-white/60 p-6 text-center text-sm text-stone-500">
            {nearbyMap
              ? 'No items found within this radius right now.'
              : 'No items listed in this category right now.'}
          </div>
        )}

        <div className="space-y-3">
          {filteredListings.map((item) => {
            const soldOut = item.quantity_available === 0
            const standInfo = standsMap[item.stand_id]
            const selectedQty = Math.min(quantities[item.id] ?? 1, Math.max(item.quantity_available, 1))
            const nearbyInfo = nearbyMap?.get(item.stand_id)
            return (
              <div
                key={item.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-amber-900/10 bg-white shadow-[0_2px_8px_rgba(45,35,20,0.04)] p-4 shadow-sm"
              >
                <div>
                  {standInfo && (
                      <Link
                        href={`/stand/${item.stand_id}`}
                        className="group mb-2 inline-flex items-center gap-2"
                      >
                        {standInfo.image_url ? (
                          <img
                            src={standInfo.image_url}
                            alt={standInfo.name}
                            className="h-7 w-7 shrink-0 rounded-full border border-amber-900/15 object-cover"
                          />
                        ) : (
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-amber-900/15 bg-[#FAF7F2] text-xs">
                            🏡
                          </span>
                        )}
                        <span className="truncate text-xs font-semibold text-stone-600 group-hover:text-[#2F5233] group-hover:underline">
                          {standInfo.name} →
                        </span>
                      </Link>
                    )}
                    {item.image_url && (
                      <img
                        src={item.image_url}
                        alt={item.title}
                        className="mb-2 h-36 w-full rounded-xl object-cover"
                      />
                    )}
                    {(() => {
                      const cat = getCategoryMeta(item.category)
                      return (
                        <span className={`mb-1 inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${cat.badgeClass}`}>
                          <span>{cat.icon}</span>
                          <span>{cat.label}</span>
                        </span>
                      )
                    })()}
                    <h2 className="font-semibold">{item.title}</h2>
                  <p className="text-sm text-stone-500">
                    ${(item.price_cents / 100).toFixed(2)} / {item.unit} ·{' '}
                    <span className={soldOut ? 'font-medium text-red-600' : 'font-medium text-[#2F5233]'}>
                      {soldOut ? 'Sold out' : `${item.quantity_available} left`}
                    </span>
                    {formatUpdatedAgo(item.updated_at) && (
                      <span className="whitespace-nowrap text-xs text-stone-400">
                        {' '}· {formatUpdatedAgo(item.updated_at)}
                      </span>
                    )}
                  </p>
                  {nearbyInfo && (
                    <p className="mt-0.5 text-xs font-medium text-[#2F5233]">
                      {nearbyInfo.name} · {nearbyInfo.distance_miles} mi away
                    </p>
                  )}
                  <p className="mt-0.5 text-xs capitalize text-stone-500">
                    Accepts: {(standsMap[item.stand_id]?.payment_methods?.length ? standsMap[item.stand_id].payment_methods! : ['cash']).join(' · ')}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  {!soldOut && item.quantity_available > 1 && (
                    <div className="flex items-center rounded-lg border border-stone-300 bg-[#FAF7F2]">
                      <button
                        type="button"
                        onClick={() => setItemQty(item.id, selectedQty - 1, item.quantity_available)}
                        disabled={selectedQty <= 1}
                        className="px-2 py-1.5 text-sm font-bold text-stone-700 disabled:opacity-30"
                      >
                        -
                      </button>
                      <span className="w-6 text-center text-xs font-semibold">
                        {selectedQty}
                      </span>
                      <button
                        type="button"
                        onClick={() => setItemQty(item.id, selectedQty + 1, item.quantity_available)}
                        disabled={selectedQty >= item.quantity_available}
                        className="px-2 py-1.5 text-sm font-bold text-stone-700 disabled:opacity-30"
                      >
                        +
                      </button>
                    </div>
                  )}
                  <button
                    onClick={() => handleReserve(item.id, selectedQty)}
                    disabled={soldOut || reservingId === item.id}
                    className="shrink-0 rounded-xl bg-[#2F5233] hover:bg-[#244027] px-3.5 py-2 text-sm font-semibold text-white active:scale-95 disabled:bg-stone-300 disabled:text-stone-500"
                  >
                    {reservingId === item.id
                      ? "Holding..."
                      : soldOut
                        ? "Sold Out"
                        : `Reserve ${selectedQty}`}
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </main>
  )
}
