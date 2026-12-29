'use client'

import { useEffect, useState, useCallback } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase'
import SellerWaitlistCard from '@/components/SellerWaitlistCard'
import { uploadStandPhoto } from '@/lib/uploadPhoto'
import AuthBar from '@/components/AuthBar'
import InventoryItemRow from '@/components/InventoryItemRow'
import CreateStandForm from '@/components/CreateStandForm'
import StandLocationCard from '@/components/StandLocationCard'
import StandSettingsCard, { type StandDetails } from '@/components/StandSettingsCard'
import type { User } from '@supabase/supabase-js'

type Stand = StandDetails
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
  { value: 'honey', label: 'Honey' },
  { value: 'pantry', label: 'Pantry Goods' },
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
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState('eggs')
  const [unit, setUnit] = useState('dozen')
  const [price, setPrice] = useState('5.00')
  const [qty, setQty] = useState('6')
  const [newImageUrl, setNewImageUrl] = useState<string | null>(null)
  const [uploadingNewPhoto, setUploadingNewPhoto] = useState(false)
  const [saving, setSaving] = useState(false)
  const [togglingOpen, setTogglingOpen] = useState(false)
  const [copiedLink, setCopiedLink] = useState(false)

  const handleUserChange = useCallback((nextUser: User | null) => {
    setUser(nextUser)
    if (!nextUser) {
      setStand(null)
      setListings([])
      setReservations([])
    }
  }, [])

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
      .select('id, name, exact_address, pickup_instructions, payment_methods, venmo_handle, image_url, is_open')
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
        .select('id, title, category, unit, price_cents, quantity_available, image_url, description')
        .eq('stand_id', standData.id)
        .eq('is_active', true)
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
    const { error } = await supabase.from('listings').update({ quantity_available: nextQty }).eq('id', id)
    if (error) setError(error.message)
    else loadData(user)
  }

  async function markPickedUp(resId: string) {
    const supabase = createClient()
    const { error } = await supabase.from('reservations').update({ status: 'completed' }).eq('id', resId)
    if (error) setError(error.message)
    else loadData(user)
  }

  async function markNoShow(res: Reservation) {
    const supabase = createClient()
    const { error: resErr } = await supabase.from('reservations').update({ status: 'expired' }).eq('id', res.id)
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

  async function handleNewItemPhotoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setUploadingNewPhoto(true)
    try {
      const publicUrl = await uploadStandPhoto(file)
      setNewImageUrl(publicUrl)
    } catch (err) {
      alert(err instanceof Error ? err.message : "Photo upload failed.")
    } finally {
      setUploadingNewPhoto(false)
    }
  }

  async function handleCopyStandLink() {
    if (!stand) return
    const url = `${window.location.origin}/stand/${stand.id}`
    try {
      await navigator.clipboard.writeText(url)
      setCopiedLink(true)
      setTimeout(() => setCopiedLink(false), 2000)
    } catch {
      window.prompt("Copy your stand link:", url)
    }
  }

  async function handleToggleOpen() {
    if (!stand) return
    const nextOpen = stand.is_open === false ? true : false
    setTogglingOpen(true)
    const supabase = createClient()
    const { error: rpcErr } = await supabase.rpc("toggle_my_stand_open", {
      p_stand_id: stand.id,
      p_is_open: nextOpen,
    })
    if (rpcErr) {
      alert(rpcErr.message)
    } else {
      setStand({ ...stand, is_open: nextOpen })
      if (nextOpen) {
        try {
          const { data: sessionData } = await supabase.auth.getSession()
          const token = sessionData.session?.access_token
          if (token) {
            const res = await fetch(`/api/stands/${stand.id}/notify-waitlist`, {
              method: 'POST',
              headers: { Authorization: `Bearer ${token}` },
            })
            if (res.ok) {
              const result = await res.json()
              if (result.sent > 0) {
                alert(`Stand reopened! Notified ${result.sent} waiting neighbor(s).`)
              }
            }
          }
        } catch (err) {
          console.error('Failed to notify waitlist:', err)
        }
      }
    }
    setTogglingOpen(false)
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
      image_url: newImageUrl,
      description: description.trim() || null,
      quantity_available: parseInt(qty, 10),
      is_active: true,
    })

    if (error) setError(error.message)
    else {
      setTitle('')
      setNewImageUrl(null)
      setDescription('')
      loadData(user)
    }
    setSaving(false)
  }

  return (
    <main className="min-h-screen bg-[#FAF7F2] p-4 text-stone-900">
      <div className="mx-auto max-w-md space-y-5">
        <header className="flex items-center justify-between pt-2">
          <div>
            <h1 className="text-2xl font-bold">Seller Dashboard</h1>
            <p className="text-sm text-stone-500">{user && stand ? stand.name : 'Manage your farm stand'}</p>
          </div>
          <Link
            href="/"
            className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm font-medium text-stone-700 hover:bg-stone-100"
          >
            ← Buyer View
          </Link>
        </header>

        <AuthBar onUserChange={handleUserChange} />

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
          <CreateStandForm onCreated={() => loadData(user)} />
        ) : (
          <>
            <div
              className={`flex items-center justify-between gap-3 rounded-xl border p-4 shadow-[0_2px_8px_rgba(45,35,20,0.04)] ${
                stand.is_open === false
                  ? "border-amber-900/15 bg-stone-100"
                  : "border-[#2F5233]/20 bg-white"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <span
                  className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                    stand.is_open === false ? "bg-stone-400" : "bg-emerald-500"
                  }`}
                />
                <div>
                  <p className="text-sm font-semibold text-stone-900">
                    {stand.is_open === false ? "Stand is Closed" : "Stand is Open"}
                  </p>
                  <p className="text-xs text-stone-500">
                    {stand.is_open === false
                      ? "Hidden from neighbors until you reopen"
                      : "Visible to neighbors in the Buyer View"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleToggleOpen}
                disabled={togglingOpen}
                className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold transition disabled:opacity-50 ${
                  stand.is_open === false
                    ? "bg-[#2F5233] text-white hover:bg-[#244027]"
                    : "border border-stone-300 bg-white text-stone-700 hover:bg-stone-50"
                }`}
              >
                {togglingOpen
                  ? "Updating..."
                  : stand.is_open === false
                  ? "Reopen Stand"
                  : "Close Stand"}
              </button>
            </div>

            <SellerWaitlistCard standId={stand.id} standName={stand.name} />

            <div className="flex items-center justify-between gap-3 rounded-xl border border-amber-900/10 bg-white p-4 shadow-[0_2px_8px_rgba(45,35,20,0.04)]">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-stone-900">
                  Share Your Stand
                </p>
                <p className="truncate text-xs text-stone-500">
                  Post on Facebook or Nextdoor so neighbors can see what&apos;s in stock
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <a
                  href={`/stand/${stand.id}`}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-50"
                >
                  Preview
                </a>
                <a
                  href={`/stand/${stand.id}/poster`}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-50"
                >
                  QR Poster
                </a>
                <button
                  type="button"
                  onClick={handleCopyStandLink}
                  className="rounded-lg bg-[#2F5233] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#244027]"
                >
                  {copiedLink ? "Copied!" : "Copy Link"}
                </button>
              </div>
            </div>

            <StandSettingsCard stand={stand} onUpdated={() => loadData(user)} />

            <StandLocationCard standId={stand.id} />

            <section className="space-y-2">
              <h2 className="text-sm font-bold uppercase tracking-wide text-stone-500">
                Pending Pickups ({reservations.length})
              </h2>
              {reservations.length === 0 ? (
                <p className="rounded-xl border border-amber-900/10 bg-white shadow-[0_2px_8px_rgba(45,35,20,0.04)] p-4 text-sm text-stone-500">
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
                        className="flex-1 rounded-lg bg-[#2F5233] hover:bg-[#244027] py-2 text-xs font-semibold text-white"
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
              <h2 className="text-sm font-bold uppercase tracking-wide text-stone-500">Inventory</h2>
              {listings.map((item) => (
                <InventoryItemRow
                  key={item.id}
                  item={item}
                  onAdjustStock={adjustStock}
                  onUpdated={() => loadData(user)}
                />
              ))}
            </section>

            <section className="space-y-2">
              <h2 className="text-sm font-bold uppercase tracking-wide text-stone-500">Add New Item</h2>
              <form onSubmit={handleAddItem} className="space-y-3 rounded-xl border border-amber-900/10 bg-white shadow-[0_2px_8px_rgba(45,35,20,0.04)] p-4">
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
                <div>
                  <label className="mb-1 block text-xs font-semibold text-stone-700">
                    Short Description (optional)
                  </label>
                  <input
                    type="text"
                    maxLength={120}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="e.g. Laid this morning, pasture-raised"
                    className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                  />
                </div>

                <div className="flex items-center gap-3 rounded-lg border border-stone-200 bg-[#FAF7F2] p-2.5">
                  {newImageUrl ? (
                    <img
                      src={newImageUrl}
                      alt="New item preview"
                      className="h-12 w-12 shrink-0 rounded-lg object-cover"
                    />
                  ) : (
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-stone-200/70 text-lg">
                      📷
                    </div>
                  )}
                  <div className="min-w-0 flex-1 space-y-1">
                    <label className="block text-xs font-semibold text-stone-700">
                      Item Photo (optional)
                    </label>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleNewItemPhotoChange}
                      disabled={uploadingNewPhoto}
                      className="block w-full text-xs text-stone-600 file:mr-2 file:rounded-md file:border-0 file:bg-stone-200 file:px-2.5 file:py-1 file:text-xs file:font-semibold file:text-stone-700"
                    />
                    {uploadingNewPhoto && (
                      <p className="text-[11px] text-stone-500">Uploading photo...</p>
                    )}
                    {newImageUrl && !uploadingNewPhoto && (
                      <button
                        type="button"
                        onClick={() => setNewImageUrl(null)}
                        className="text-[11px] font-medium text-red-600 hover:underline"
                      >
                        Remove photo
                      </button>
                    )}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={saving || uploadingNewPhoto}
                  className="w-full rounded-xl bg-[#2F5233] hover:bg-[#244027] py-2.5 text-sm font-semibold text-white disabled:opacity-50"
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