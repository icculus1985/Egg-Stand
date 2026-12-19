'use client'

import { useEffect, useState, useCallback } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase'
import AuthBar from '@/components/AuthBar'
import type { User } from '@supabase/supabase-js'

type Stand = {
  id: string
  name: string
}

type Listing = {
  id: string
  title: string
  category: string
  unit: string
  price_cents: number
  quantity_available: number
}

type Reservation = {
  id: string
  listing_id: string
  quantity: number
  total_price_cents: number
  status: string
  expires_at: string
  listings?: { title: string; unit: string } | null
}

const CATEGORIES = [
  { value: 'eggs', label: 'Eggs' },
  { value: 'baked_goods', label: 'Baked Goods' },
  { value: 'produce', label: 'Produce' },
  { value: 'meat', label: 'Meat' },
]

export default function SellerPage() {
  const [user, setUser] = useState<User | null>(null)
  const [stand, setStand] = useState<Stand | null>(null)
  const [listings, setListings] = useState<Listing[]>([])
  const [reservations, setReservations] = useState<Reservation[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [title, setTitle] = useState('')
  const [category, setCategory] = useState('eggs')
  const [unit, setUnit] = useState('dozen')
  const [price, setPrice] = useState('5.00')
  const [qty, setQty] = useState('6')
  const [saving, setSaving] = useState(false)

  const loadData = useCallback(async (currentUser: User | null) => {
    if (!currentUser) {
      setStand(null)
      setListings([])
      setReservations([])
      setLoading(false)
      return
    }

    setLoading(true)
    setError(null)
    const supabase = createClient()

    const { data: standData, error: standErr } = await supabase
      .from('stands')
      .select('id, name')
      .eq('owner_id', currentUser.id)
      .maybeSingle()

    if (standErr) {
      setError(standErr.message)
      setLoading(false)
      return
    }

    if (!standData) {
      setStand(null)
      setLoading(false)
      return
    }

    setStand(standData)

    const [listingsRes, reservationsRes] = await Promise.all([
      supabase
        .from('listings')
        .select('id, title, category, unit, price_cents, quantity_available')
        .eq('stand_id', standData.id)
        .order('title'),
      supabase
        .from('reservations')
        .select('id, listing_id, quantity, total_price_cents, status, expires_at, listings(title, unit)')
        .eq('stand_id', standData.id)
        .eq('status', 'pending')
        .order('expires_at'),
    ])

    if (listingsRes.error) setError(listingsRes.error.message)
    else setListings(listingsRes.data ?? [])

    if (reservationsRes.error) setError(reservationsRes.error.message)
    else setReservations((reservationsRes.data as unknown as Reservation[]) ?? [])

    setLoading(false)
  }, [])

  useEffect(() => {
    loadData(user)
    if (!user) return

    const supabase = createClient()
    const channel = supabase
      .channel('seller-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'reservations' }, () => loadData(user))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'listings' }, () => loadData(user))
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [user, loadData])

  async function adjustStock(id: string, nextQty: number) {
    if (nextQty < 0) return
    const supabase = createClient()
    const { error } = await supabase
      .from('listings')
      .update({ quantity_available: nextQty })
      .eq('id', id)
    if (error) setError(error.message)
    else loadData(user)
  }

  async function markPickedUp(resId: string) {
    const supabase = createClient()
    const { error } = await supabase
      .from('reservations')
      .update({ status: 'completed' })
      .eq('id', resId)
    if (error) setError(error.message)
    else loadData(user)
  }

  async function markNoShow(res: Reservation) {
    const supabase = createClient()
    const { error: resErr } = await supabase
      .from('reservations')
      .update({ status: 'expired' })
      .eq('id', res.id)

    if (resErr) {
      setError(resErr.message)
      return
    }

    const currentItem = listings.find((l) => l.id === res.listing_id)
    if (currentItem) {
      await supabase
        .from('listings')
        .update({ quantity_available: currentItem.quantity_available + res.quantity })
        .eq('id', res.listing_id)
    }
    loadData(user)
  }

  async function handleAddItem(e: React.FormEvent) {
    e.preventDefault()
    if (!stand) return
    setSaving(true)
    setError(null)

    const supabase = createClient()
    const { error } = await supabase.from('listings').insert({
      stand_id: stand.id,
      title: title.trim(),
      category,
      unit: unit.trim(),
      price_cents: Math.round(parseFloat(price) * 100),
      quantity_available: parseInt(qty, 10),
      is_active: true,
    })

    if (error) setError(error.message)
    else {
      setTitle('')
      loadData(user)
    }
    setSaving(false)
  }

  return (
    <main className="min-h-screen bg-stone-50 p-4 text-stone-900">
      <div className="mx-auto max-w-md space-y-5">
        <header className="flex items-center justify-between pt-2">
          <div>
            <h1 className="text-2xl font-bold">Seller Dashboard</h1>
            <p className="text-sm text-stone-500">{stand ? stand.name : 'Manage your farm stand'}</p>
          </div>
          <Link
            href="/"
            className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm font-medium text-stone-700 hover:bg-stone-100"
          >
            ← Buyer View
          </Link>
        </header>

        <AuthBar onUserChange={setUser} />

        {error && (
          <div className="rounded-lg bg-red-100 p-3 text-sm text-red-800">
            <strong>Error:</strong> {error}
          </div>
        )}

        {!user ? (
          <div className="rounded-xl border border-dashed border-stone-300 bg-white p-6 text-center text-sm text-stone-600">
            Sign in above with your seller email to manage stock and pickups.
          </div>
        ) : loading ? (
          <p className="text-sm text-stone-500">Loading your stand...</p>
        ) : !stand ? (
          <div className="rounded-xl border border-dashed border-stone-300 bg-white p-6 text-center text-sm text-stone-600">
            No farm stand is linked to <strong>{user.email}</strong> yet.
          </div>
        ) : (
          <>
            <section className="space-y-2">
              <h2 className="text-sm font-bold uppercase tracking-wide text-stone-500">
                Pending Pickups ({reservations.length})
              </h2>
              {reservations.length === 0 ? (
                <p className="rounded-xl border border-stone-200 bg-white p-4 text-sm text-stone-500">
                  No pending pickups right now.
                </p>
              ) : (
                reservations.map((res) => (
                  <div key={res.id} className="space-y-2 rounded-xl border border-amber-300 bg-amber-50 p-4">
                    <div className="flex items-center justify-between">
                      <p className="font-semibold">
                        {res.quantity} {res.listings?.unit} {res.listings?.title}
                      </p>
                      <span className="text-sm font-bold">${(res.total_price_cents / 100).toFixed(2)}</span>
                    </div>
                    <p className="text-xs text-stone-600">
                      Expires {new Date(res.expires_at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}
                    </p>
                    <div className="flex gap-2 pt-1">
                      <button
                        onClick={() => markPickedUp(res.id)}
                        className="flex-1 rounded-lg bg-emerald-600 py-2 text-xs font-semibold text-white"
                      >
                        Picked Up
                      </button>
                      <button
                        onClick={() => markNoShow(res)}
                        className="flex-1 rounded-lg border border-stone-300 bg-white py-2 text-xs font-semibold text-stone-700"
                      >
                        No-Show (Restock)
                      </button>
                    </div>
                  </div>
                ))
              )}
            </section>

            <section className="space-y-2">
              <h2 className="text-sm font-bold uppercase tracking-wide text-stone-500">
                Inventory
              </h2>
              {listings.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between rounded-xl border border-stone-200 bg-white p-4"
                >
                  <div>
                    <p className="font-semibold">{item.title}</p>
                    <p className="text-xs text-stone-500">
                      ${(item.price_cents / 100).toFixed(2)} / {item.unit}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => adjustStock(item.id, item.quantity_available - 1)}
                      className="h-8 w-8 rounded-lg border border-stone-300 font-bold"
                    >
                      -
                    </button>
                    <span className="w-6 text-center font-semibold">{item.quantity_available}</span>
                    <button
                      onClick={() => adjustStock(item.id, item.quantity_available + 1)}
                      className="h-8 w-8 rounded-lg border border-stone-300 font-bold"
                    >
                      +
                    </button>
                  </div>
                </div>
              ))}
            </section>

            <section className="space-y-2">
              <h2 className="text-sm font-bold uppercase tracking-wide text-stone-500">
                Add New Item
              </h2>
              <form onSubmit={handleAddItem} className="space-y-3 rounded-xl border border-stone-200 bg-white p-4">
                <input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Item name (e.g. Duck Eggs)"
                  className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                />
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={category}
                    onChange={(e) => set

cat << 'EOF' > app/seller/page.tsx
'use client'

import { useEffect, useState, useCallback } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase'
import AuthBar from '@/components/AuthBar'
import type { User } from '@supabase/supabase-js'

type Stand = {
  id: string
  name: string
}

type Listing = {
  id: string
  title: string
  category: string
  unit: string
  price_cents: number
  quantity_available: number
}

type Reservation = {
  id: string
  listing_id: string
  quantity: number
  total_price_cents: number
  status: string
  expires_at: string
  listings?: { title: string; unit: string } | null
}

const CATEGORIES = [
  { value: 'eggs', label: 'Eggs' },
  { value: 'baked_goods', label: 'Baked Goods' },
  { value: 'produce', label: 'Produce' },
  { value: 'meat', label: 'Meat' },
]

export default function SellerPage() {
  const [user, setUser] = useState<User | null>(null)
  const [stand, setStand] = useState<Stand | null>(null)
  const [listings, setListings] = useState<Listing[]>([])
  const [reservations, setReservations] = useState<Reservation[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [title, setTitle] = useState('')
  const [category, setCategory] = useState('eggs')
  const [unit, setUnit] = useState('dozen')
  const [price, setPrice] = useState('5.00')
  const [qty, setQty] = useState('6')
  const [saving, setSaving] = useState(false)

  const loadData = useCallback(async (currentUser: User | null) => {
    if (!currentUser) {
      setStand(null)
      setListings([])
      setReservations([])
      setLoading(false)
      return
    }

    setLoading(true)
    setError(null)
    const supabase = createClient()

    const { data: standData, error: standErr } = await supabase
      .from('stands')
      .select('id, name')
      .eq('owner_id', currentUser.id)
      .maybeSingle()

    if (standErr) {
      setError(standErr.message)
      setLoading(false)
      return
    }

    if (!standData) {
      setStand(null)
      setLoading(false)
      return
    }

    setStand(standData)

    const [listingsRes, reservationsRes] = await Promise.all([
      supabase
        .from('listings')
        .select('id, title, category, unit, price_cents, quantity_available')
        .eq('stand_id', standData.id)
        .order('title'),
      supabase
        .from('reservations')
        .select('id, listing_id, quantity, total_price_cents, status, expires_at, listings(title, unit)')
        .eq('stand_id', standData.id)
        .eq('status', 'pending')
        .order('expires_at'),
    ])

    if (listingsRes.error) setError(listingsRes.error.message)
    else setListings(listingsRes.data ?? [])

    if (reservationsRes.error) setError(reservationsRes.error.message)
    else setReservations((reservationsRes.data as unknown as Reservation[]) ?? [])

    setLoading(false)
  }, [])

  useEffect(() => {
    loadData(user)
    if (!user) return

    const supabase = createClient()
    const channel = supabase
      .channel('seller-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'reservations' }, () => loadData(user))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'listings' }, () => loadData(user))
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [user, loadData])

  async function adjustStock(id: string, nextQty: number) {
    if (nextQty < 0) return
    const supabase = createClient()
    const { error } = await supabase
      .from('listings')
      .update({ quantity_available: nextQty })
      .eq('id', id)
    if (error) setError(error.message)
    else loadData(user)
  }

  async function markPickedUp(resId: string) {
    const supabase = createClient()
    const { error } = await supabase
      .from('reservations')
      .update({ status: 'completed' })
      .eq('id', resId)
    if (error) setError(error.message)
    else loadData(user)
  }

  async function markNoShow(res: Reservation) {
    const supabase = createClient()
    const { error: resErr } = await supabase
      .from('reservations')
      .update({ status: 'expired' })
      .eq('id', res.id)

    if (resErr) {
      setError(resErr.message)
      return
    }

    const currentItem = listings.find((l) => l.id === res.listing_id)
    if (currentItem) {
      await supabase
        .from('listings')
        .update({ quantity_available: currentItem.quantity_available + res.quantity })
        .eq('id', res.listing_id)
    }
    loadData(user)
  }

  async function handleAddItem(e: React.FormEvent) {
    e.preventDefault()
    if (!stand) return
    setSaving(true)
    setError(null)

    const supabase = createClient()
    const { error } = await supabase.from('listings').insert({
      stand_id: stand.id,
      title: title.trim(),
      category,
      unit: unit.trim(),
      price_cents: Math.round(parseFloat(price) * 100),
      quantity_available: parseInt(qty, 10),
      is_active: true,
    })

    if (error) setError(error.message)
    else {
      setTitle('')
      loadData(user)
    }
    setSaving(false)
  }

  return (
    <main className="min-h-screen bg-stone-50 p-4 text-stone-900">
      <div className="mx-auto max-w-md space-y-5">
        <header className="flex items-center justify-between pt-2">
          <div>
            <h1 className="text-2xl font-bold">Seller Dashboard</h1>
            <p className="text-sm text-stone-500">{stand ? stand.name : 'Manage your farm stand'}</p>
          </div>
          <Link
            href="/"
            className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm font-medium text-stone-700 hover:bg-stone-100"
          >
            ← Buyer View
          </Link>
        </header>

        <AuthBar onUserChange={setUser} />

        {error && (
          <div className="rounded-lg bg-red-100 p-3 text-sm text-red-800">
            <strong>Error:</strong> {error}
          </div>
        )}

        {!user ? (
          <div className="rounded-xl border border-dashed border-stone-300 bg-white p-6 text-center text-sm text-stone-600">
            Sign in above with your seller email to manage stock and pickups.
          </div>
        ) : loading ? (
          <p className="text-sm text-stone-500">Loading your stand...</p>
        ) : !stand ? (
          <div className="rounded-xl border border-dashed border-stone-300 bg-white p-6 text-center text-sm text-stone-600">
            No farm stand is linked to <strong>{user.email}</strong> yet.
          </div>
        ) : (
          <>
            <section className="space-y-2">
              <h2 className="text-sm font-bold uppercase tracking-wide text-stone-500">
                Pending Pickups ({reservations.length})
              </h2>
              {reservations.length === 0 ? (
                <p className="rounded-xl border border-stone-200 bg-white p-4 text-sm text-stone-500">
                  No pending pickups right now.
                </p>
              ) : (
                reservations.map((res) => (
                  <div key={res.id} className="space-y-2 rounded-xl border border-amber-300 bg-amber-50 p-4">
                    <div className="flex items-center justify-between">
                      <p className="font-semibold">
                        {res.quantity} {res.listings?.unit} {res.listings?.title}
                      </p>
                      <span className="text-sm font-bold">${(res.total_price_cents / 100).toFixed(2)}</span>
                    </div>
                    <p className="text-xs text-stone-600">
                      Expires {new Date(res.expires_at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}
                    </p>
                    <div className="flex gap-2 pt-1">
                      <button
                        onClick={() => markPickedUp(res.id)}
                        className="flex-1 rounded-lg bg-emerald-600 py-2 text-xs font-semibold text-white"
                      >
                        Picked Up
                      </button>
                      <button
                        onClick={() => markNoShow(res)}
                        className="flex-1 rounded-lg border border-stone-300 bg-white py-2 text-xs font-semibold text-stone-700"
                      >
                        No-Show (Restock)
                      </button>
                    </div>
                  </div>
                ))
              )}
            </section>

            <section className="space-y-2">
              <h2 className="text-sm font-bold uppercase tracking-wide text-stone-500">
                Inventory
              </h2>
              {listings.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between rounded-xl border border-stone-200 bg-white p-4"
                >
                  <div>
                    <p className="font-semibold">{item.title}</p>
                    <p className="text-xs text-stone-500">
                      ${(item.price_cents / 100).toFixed(2)} / {item.unit}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => adjustStock(item.id, item.quantity_available - 1)}
                      className="h-8 w-8 rounded-lg border border-stone-300 font-bold"
                    >
                      -
                    </button>
                    <span className="w-6 text-center font-semibold">{item.quantity_available}</span>
                    <button
                      onClick={() => adjustStock(item.id, item.quantity_available + 1)}
                      className="h-8 w-8 rounded-lg border border-stone-300 font-bold"
                    >
                      +
                    </button>
                  </div>
                </div>
              ))}
            </section>

            <section className="space-y-2">
              <h2 className="text-sm font-bold uppercase tracking-wide text-stone-500">
                Add New Item
              </h2>
              <form onSubmit={handleAddItem} className="space-y-3 rounded-xl border border-stone-200 bg-white p-4">
                <input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Item name (e.g. Duck Eggs)"
                  className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                />
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="rounded-lg border border-stone-300 px-3 py-2 text-sm"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c.value} value={c.value}>{c.label}</option>
                    ))}
                  </select>
                  <input
                    required
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                    placeholder="Unit (dozen, loaf)"
                    className="rounded-lg border border-stone-300 px-3 py-2 text-sm"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    required
                    type="number"
                    step="0.01"
                    min="0"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    placeholder="Price ($)"
                    className="rounded-lg border border-stone-300 px-3 py-2 text-sm"
                  />
                  <input
                    required
                    type="number"
                    min="0"
                    value={qty}
                    onChange={(e) => setQty(e.target.value)}
                    placeholder="Qty"
                    className="rounded-lg border border-stone-300 px-3 py-2 text-sm"
                  />
                </div>
                <button
                  type="submit"
                  disabled={saving}
                  className="w-full rounded-xl bg-stone-900 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
                >
                  {saving ? 'Adding...' : 'Add Item'}
                </button>
              </form>
            </section>
          </>
        )}
      </div>
    </main>
  )
}
