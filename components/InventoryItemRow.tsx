'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase'
import { getCategoryMeta } from '@/lib/categories'

export type SellerListing = {
  id: string
  title: string
  category: string
  unit: string
  price_cents: number
  quantity_available: number
}

const CATEGORIES = [
  { value: 'eggs', label: 'Eggs' },
  { value: 'baked_goods', label: 'Baked Goods' },
  { value: 'produce', label: 'Produce' },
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
  const [saving, setSaving] = useState(false)
  const [confirmRemove, setConfirmRemove] = useState(false)
  const [error, setError] = useState<string | null>(null)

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
                setError(null)
              }}
              className="rounded-lg border border-stone-300 px-3 py-1.5 text-xs font-semibold text-stone-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-[#2F5233] hover:bg-[#244027] px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save'}
            </button>
          </div>
        </div>
      </form>
    )
  }

  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-amber-900/10 bg-white shadow-[0_2px_8px_rgba(45,35,20,0.04)] p-4">
      <div className="min-w-0">
        {(() => {
          const cat = getCategoryMeta(item.category)
          return (
            <span className={`mb-1 inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${cat.badgeClass}`}>
              <span>{cat.icon}</span>
              <span>{cat.label}</span>
            </span>
          )
        })()}
        <p className="truncate font-semibold">{item.title}</p>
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
