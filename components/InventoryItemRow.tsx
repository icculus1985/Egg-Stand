'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase'
import { getCategoryMeta } from '@/lib/categories'
import { uploadStandPhoto } from '@/lib/uploadPhoto'

export type SellerListing = {
  id: string
  title: string
  category: string
  unit: string
  price_cents: number
  quantity_available: number
  image_url?: string | null
  description?: string | null
}

const CATEGORIES = [
  { value: 'eggs', label: 'Eggs' },
  { value: 'baked_goods', label: 'Baked Goods' },
  { value: 'produce', label: 'Produce' },
  { value: 'honey', label: 'Honey' },
  { value: 'pantry', label: 'Pantry Goods' },
  { value: 'meat', label: 'Meat' },
]

export default function InventoryItemRow({
  item,
  onAdjustStock,
  onUpdated,
}: {
  item: SellerListing
  onAdjustStock: (id: string, nextQty: number) => void
  onUpdated: () => void
}) {
  const [editing, setEditing] = useState(false)
  const [title, setTitle] = useState(item.title)
  const [category, setCategory] = useState(item.category)
  const [unit, setUnit] = useState(item.unit)
  const [price, setPrice] = useState((item.price_cents / 100).toFixed(2))
  const [imageUrl, setImageUrl] = useState<string | null>(item.image_url ?? null)
  const [description, setDescription] = useState(item.description ?? '')
  const [uploading, setUploading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [confirmRemove, setConfirmRemove] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    setError(null)
    try {
      const publicUrl = await uploadStandPhoto(file)
      setImageUrl(publicUrl)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Photo upload failed.')
    } finally {
      setUploading(false)
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    setError(null)

    const supabase = createClient()
    const { error: updateErr } = await supabase
      .from('listings')
      .update({
        title: title.trim(),
        category,
        unit: unit.trim(),
        price_cents: Math.round(parseFloat(price) * 100),
        image_url: imageUrl,
        description: description.trim() || null,
      })
      .eq('id', item.id)

    if (updateErr) {
      setError(updateErr.message)
      setSaving(false)
    } else {
      setEditing(false)
      setSaving(false)
      onUpdated()
    }
  }

  async function handleRemove() {
    setSaving(true)
    setError(null)

    const supabase = createClient()
    const { error: removeErr } = await supabase
      .from('listings')
      .update({ is_active: false })
      .eq('id', item.id)

    if (removeErr) {
      setError(removeErr.message)
      setSaving(false)
    } else {
      onUpdated()
    }
  }

  const cat = getCategoryMeta(item.category)

  if (editing) {
    return (
      <form
        onSubmit={handleSave}
        className="space-y-3 rounded-xl border-2 border-stone-300 bg-white p-4 shadow-sm"
      >
        {error && (
          <p className="rounded-lg bg-red-100 p-2 text-xs text-red-700">{error}</p>
        )}

        <input
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Item name"
          className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
        />

        <div className="grid grid-cols-3 gap-2">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="rounded-lg border border-stone-300 px-2 py-2 text-xs"
          >
            {CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
          <input
            required
            value={unit}
            onChange={(e) => setUnit(e.target.value)}
            placeholder="Unit"
            className="rounded-lg border border-stone-300 px-2.5 py-2 text-xs"
          />
          <input
            required
            type="number"
            step="0.01"
            min="0"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder="Price ($)"
            className="rounded-lg border border-stone-300 px-2.5 py-2 text-xs"
          />
        </div>

        <div className="flex items-center gap-3 rounded-lg border border-stone-200 bg-[#FAF7F2] p-2.5">
          {imageUrl ? (
            <img
              src={imageUrl}
              alt={title}
              className="h-12 w-12 shrink-0 rounded-lg object-cover"
            />
          ) : (
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-stone-200/70 text-lg">
              {cat.icon}
            </div>
          )}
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
            className="w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
          />
        </div>

        <div className="min-w-0 flex-1 space-y-1">
            <label className="block text-xs font-semibold text-stone-700">
              Item Photo (optional)
            </label>
            <input
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              disabled={uploading}
              className="block w-full text-xs text-stone-600 file:mr-2 file:rounded-md file:border-0 file:bg-stone-200 file:px-2.5 file:py-1 file:text-xs file:font-semibold file:text-stone-700"
            />
            {uploading && (
              <p className="text-[11px] text-stone-500">Uploading photo...</p>
            )}
            {imageUrl && !uploading && (
              <button
                type="button"
                onClick={() => setImageUrl(null)}
                className="text-[11px] font-medium text-red-600 hover:underline"
              >
                Remove photo
              </button>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 pt-1">
          {confirmRemove ? (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleRemove}
                disabled={saving}
                className="rounded-lg bg-red-600 px-2.5 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
              >
                Confirm Remove
              </button>
              <button
                type="button"
                onClick={() => setConfirmRemove(false)}
                className="text-xs text-stone-500 underline"
              >
                Keep
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmRemove(true)}
              className="text-xs font-medium text-red-600 hover:underline"
            >
              Remove item
            </button>
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setEditing(false)
                setConfirmRemove(false)
                setImageUrl(item.image_url ?? null)
                setDescription(item.description ?? '')
                setError(null)
              }}
              className="rounded-lg border border-stone-300 px-3 py-1.5 text-xs font-semibold text-stone-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || uploading}
              className="rounded-lg bg-[#2F5233] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#244027] disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save'}
            </button>
          </div>
        </div>
      </form>
    )
  }

  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-amber-900/10 bg-white p-4 shadow-[0_2px_8px_rgba(45,35,20,0.04)]">
      <div className="flex min-w-0 items-center gap-3">
        {item.image_url && (
          <img
            src={item.image_url}
            alt={item.title}
            className="h-12 w-12 shrink-0 rounded-lg object-cover"
          />
        )}
        <div className="min-w-0">
          <span
            className={`mb-1 inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${cat.badgeClass}`}
          >
            <span>{cat.icon}</span>
            <span>{cat.label}</span>
          </span>
          <p className="truncate font-semibold">{item.title}</p>
          {item.description && (
            <p className="text-xs text-stone-500">{item.description}</p>
          )}
          <div className="flex items-center gap-2 text-xs text-stone-500">
            <span>
              ${(item.price_cents / 100).toFixed(2)} / {item.unit}
            </span>
            <span>·</span>
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="font-medium text-[#2F5233] hover:underline"
            >
              Edit
            </button>
            {item.quantity_available > 0 ? (
              <>
                <span className="text-stone-300">·</span>
                <button
                  type="button"
                  onClick={() => onAdjustStock(item.id, 0)}
                  className="text-xs font-medium text-red-600 hover:underline"
                >
                  Sold Out
                </button>
              </>
            ) : (
              <>
                <span className="text-stone-300">·</span>
                <span className="text-xs font-semibold text-red-600">
                  Sold out
                </span>
              </>
            )}
          </div>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <button
          onClick={() => onAdjustStock(item.id, item.quantity_available - 1)}
          className="h-8 w-8 rounded-lg border border-stone-300 font-bold"
        >
          -
        </button>
        <span className="w-6 text-center font-semibold">
          {item.quantity_available}
        </span>
        <button
          onClick={() => onAdjustStock(item.id, item.quantity_available + 1)}
          className="h-8 w-8 rounded-lg border border-stone-300 font-bold"
        >
          +
        </button>
      </div>
    </div>
  )
}
