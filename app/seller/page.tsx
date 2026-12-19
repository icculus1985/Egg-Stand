'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase'

type Listing = {
  id: string
  title: string
  category: string
  unit: string
  price_cents: number
  quantity_available: number
}

type ActiveReservation = {
  id: string
  quantity: number
  total_price_cents: number
  expires_at: string
  listings: { title: string; unit: string } | null
  profiles: { full_name: string } | null
}

const CATEGORIES = [
  { value: 'eggs', label: 'Eggs' },
  { value: 'baked_goods', label: 'Baked Goods (Pies, Bread)' },
  { value: 'produce', label: 'Produce' },
  { value: 'meat', label: 'Meat' },
  { value: 'dairy', label: 'Dairy' },
  { value: 'honey', label: 'Honey' },
  { value: 'other', label: 'Other' },
]

export default function SellerDashboard() {
  const [standId, setStandId] = useState<string | null>(null)
  const [listings, setListings] = useState<Listing[]>([])
  const [reservations, setReservations] = useState<ActiveReservation[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [savingId, setSavingId] = useState<string | null>(null)
  const [resolvingId, setResolvingId] = useState<string | null>(null)

  // New Item form state
  const [showAddForm, setShowAddForm] = useState(false)
  const [adding, setAdding] = useState(false)
  const [title, setTitle] = useState('')
  const [category, setCategory] = useState('eggs')
  const [unit, setUnit] = useState('dozen')
  const [priceDollars, setPriceDollars] = useState('')
  const [initialQty, setInitialQty] = useState('1')

  async function loadDashboard() {
    const supabase = createClient()

    const [standRes, listingsRes, reservationsRes] = await Promise.all([
      supabase.from('stands').select('id').limit(1).single(),
      supabase
        .from('listings')
        .select('id, title, category, unit, price_cents, quantity_available')
        .eq('is_active', true)
        .order('title'),
      supabase
        .from('reservations')
        .select(
          'id, quantity, total_price_cents, expires_at, listings(title, unit), profiles(full_name)'
        )
        .eq('status', 'active')
        .order('created_at', { ascending: true }),
    ])

    if (standRes.data) {
      setStandId(standRes.data.id)
    }

    if (listingsRes.error) {
      setError(listingsRes.error.message)
    } else {
      setListings(listingsRes.data ?? [])
    }

    if (reservationsRes.error) {
      setError(reservationsRes.error.message)
    } else {
      setReservations(
        (reservationsRes.data as unknown as ActiveReservation[]) ?? []
      )
    }

    setLoading(false)
  }

  useEffect(() => {
    loadDashboard()

    const supabase = createClient()
    const channel = supabase
      .channel('seller-dashboard-live')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'reservations' },
        () => {
          loadDashboard()
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'listings' },
        () => {
          loadDashboard()
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [])

  async function handleAddItem(e: React.FormEvent) {
    e.preventDefault()
    if (!standId) {
      setError('No stand found in database.')
      return
    }

    const parsedPrice = parseFloat(priceDollars)
    const parsedQty = parseInt(initialQty, 10)

    if (!title.trim() || isNaN(parsedPrice) || parsedPrice < 0 || isNaN(parsedQty) || parsedQty < 0) {
      setError('Please enter a valid title, price, and starting quantity.')
      return
    }

    setAdding(true)
    setError(null)

    const supabase = createClient()
    const { error } = await supabase.from('listings').insert({
      stand_id: standId,
      title: title.trim(),
      category,
      unit: unit.trim() || 'each',
      price_cents: Math.round(parsedPrice * 100),
      quantity_available: parsedQty,
      is_active: true,
    })

    if (error) {
      setError(error.message)
    } else {
      setTitle('')
      setCategory('eggs')
      setUnit('dozen')
      setPriceDollars('')
      setInitialQty('1')
      setShowAddForm(false)
      await loadDashboard()
    }

    setAdding(false)
  }

  async function adjustQuantity(id: string, delta: number) {
    const target = listings.find((item) => item.id === id)
    if (!target) return

    const newQuantity = Math.max(0, target.quantity_available + delta)
    if (newQuantity === target.quantity_available) return

    setListings((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, quantity_available: newQuantity } : item
      )
    )
    setSavingId(id)
    setError(null)

    const supabase = createClient()
    const { error } = await supabase
      .from('listings')
      .update({
        quantity_available: newQuantity,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)

    if (error) {
      setError(error.message)
      setListings((prev) =>
        prev.map((item) =>
          item.id === id
            ? { ...item, quantity_available: target.quantity_available }
            : item
        )
      )
    }

    setSavingId(null)
  }

  async function handleResolve(
    reservationId: string,
    action: 'picked_up' | 'no_show'
  ) {
    setResolvingId(reservationId)
    setError(null)

    const supabase = createClient()
    const { error } = await supabase.rpc('resolve_reservation', {
      p_reservation_id: reservationId,
      p_action: action,
    })

    if (error) {
      setError(error.message)
    } else {
      await loadDashboard()
    }

    setResolvingId(null)
  }

  return (
    <main className="min-h-screen bg-stone-100 p-4 text-stone-900">
      <div className="mx-auto max-w-md space-y-6">
        <header className="flex items-center justify-between pt-2">
          <div>
            <h1 className="text-2xl font-bold">Seller Stand</h1>
            <p className="text-sm text-stone-500">Manage pickups & live stock</p>
          </div>
          <Link
            href="/"
            className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50"
          >
            Buyer View →
          </Link>
        </header>

        {loading && <p className="text-stone-500">Loading your stand...</p>}

        {error && (
          <div className="rounded-lg bg-red-100 p-4 text-sm text-red-800">
            <strong>Error:</strong> {error}
          </div>
        )}

        {/* Active Reservations Section */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold uppercase tracking-wide text-stone-500">
              Pending Pickups
            </h2>
            <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
              {reservations.length} active
            </span>
          </div>

          {!loading && reservations.length === 0 && (
            <div className="rounded-xl border border-dashed border-stone-300 bg-white/60 p-4 text-center text-sm text-stone-500">
              No active reservations right now.
            </div>
          )}

          {reservations.map((res) => (
            <div
              key={res.id}
              className="rounded-2xl border border-amber-200 bg-white p-4 shadow-sm space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-semibold text-stone-900">
                    {res.quantity} {res.listings?.unit ?? 'item'} ·{' '}
                    {res.listings?.title ?? 'Unknown item'}
                  </p>
                  <p className="text-sm text-stone-500">
                    {res.profiles?.full_name ?? 'Customer'} · $
                    {(res.total_price_cents / 100).toFixed(2)}
                  </p>
                </div>
                <span className="shrink-0 text-xs font-medium text-amber-700">
                  Exp.{' '}
                  {new Date(res.expires_at).toLocaleTimeString([], {
                    hour: 'numeric',
                    minute: '2-digit',
                  })}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => handleResolve(res.id, 'picked_up')}
                  disabled={resolvingId === res.id}
                  className="rounded-xl bg-emerald-600 px-3 py-2.5 text-sm font-semibold text-white active:scale-95 disabled:opacity-50"
                >
                  ✓ Picked Up
                </button>
                <button
                  onClick={() => handleResolve(res.id, 'no_show')}
                  disabled={resolvingId === res.id}
                  className="rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-sm font-semibold text-red-700 active:scale-95 disabled:opacity-50"
                >
                  ↺ No-Show (Restock)
                </button>
              </div>
            </div>
          ))}
        </section>

        {/* Live Inventory Section */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold uppercase tracking-wide text-stone-500">
              Live Inventory
            </h2>
            <button
              onClick={() => setShowAddForm((prev) => !prev)}
              className="rounded-lg bg-stone-900 px-3 py-1.5 text-xs font-semibold text-white active:scale-95"
            >
              {showAddForm ? 'Cancel' : '+ Add Item'}
            </button>
          </div>

          {showAddForm && (
            <form
              onSubmit={handleAddItem}
              className="rounded-2xl border border-stone-300 bg-white p-4 shadow-sm space-y-3"
            >
              <h3 className="font-semibold text-stone-900">New Stand Item</h3>

              <div>
                <label className="block text-xs font-medium text-stone-600 mb-1">
                  Item Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Homemade Apple Pie"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-stone-600 mb-1">
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
                  >
                    {CATEGORIES.map((cat) => (
                      <option key={cat.value} value={cat.value}>
                        {cat.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-stone-600 mb-1">
                    Unit
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="dozen, pie, lb..."
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                    className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-stone-600 mb-1">
                    Price ($)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    placeholder="12.00"
                    value={priceDollars}
                    onChange={(e) => setPriceDollars(e.target.value)}
                    className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-stone-600 mb-1">
                    Starting Stock
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={initialQty}
                    onChange={(e) => setInitialQty(e.target.value)}
                    className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={adding}
                className="w-full rounded-xl bg-emerald-600 py-2.5 text-sm font-semibold text-white active:scale-95 disabled:opacity-50"
              >
                {adding ? 'Adding...' : 'Save Item to Stand'}
              </button>
            </form>
          )}

          {listings.map((item) => (
            <div
              key={item.id}
              className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm"
            >
              <div className="mb-4 flex items-start justify-between">
                <div>
                  <h3 className="text-lg font-semibold leading-tight">
                    {item.title}
                  </h3>
                  <p className="text-sm text-stone-500">
                    ${(item.price_cents / 100).toFixed(2)} / {item.unit}
                  </p>
                </div>
                {savingId === item.id && (
                  <span className="text-xs font-medium text-stone-400">
                    Saving...
                  </span>
                )}
              </div>

              <div className="flex items-center justify-between gap-4">
                <button
                  onClick={() => adjustQuantity(item.id, -1)}
                  disabled={item.quantity_available === 0}
                  aria-label={`Decrease ${item.title}`}
                  className="flex h-16 w-16 items-center justify-center rounded-xl bg-stone-200 text-3xl font-bold text-stone-800 active:scale-95 disabled:opacity-30"
                >
                  −
                </button>

                <div className="text-center">
                  <div className="text-4xl font-bold tabular-nums">
                    {item.quantity_available}
                  </div>
                  <div className="text-xs uppercase tracking-wide text-stone-500">
                    {item.unit}s left
                  </div>
                </div>

                <button
                  onClick={() => adjustQuantity(item.id, 1)}
                  aria-label={`Increase ${item.title}`}
                  className="flex h-16 w-16 items-center justify-center rounded-xl bg-emerald-600 text-3xl font-bold text-white active:scale-95"
                >
                  +
                </button>
              </div>
            </div>
          ))}
        </section>
      </div>
    </main>
  )
}
