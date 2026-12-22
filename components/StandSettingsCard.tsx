'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase'
import { uploadStandPhoto } from '@/lib/uploadPhoto'

export type StandDetails = {
  id: string
  name: string
  exact_address: string
  pickup_instructions: string | null
  payment_methods: string[]
  venmo_handle: string | null
  image_url?: string | null
  is_open?: boolean
}

const PAYMENT_OPTIONS = [
  { value: 'cash', label: 'Cash' },
  { value: 'venmo', label: 'Venmo' },
  { value: 'zelle', label: 'Zelle' },
]

export default function StandSettingsCard({
  stand,
  onUpdated,
}: {
  stand: StandDetails
  onUpdated: () => void
}) {
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState(stand.name)
  const [address, setAddress] = useState(stand.exact_address ?? '')
  const [instructions, setInstructions] = useState(stand.pickup_instructions ?? '')
  const [payments, setPayments] = useState<string[]>(
    stand.payment_methods?.length ? stand.payment_methods : ['cash']
  )
  const [venmoHandle, setVenmoHandle] = useState(stand.venmo_handle ?? '')
  const [imageUrl, setImageUrl] = useState<string | null>(stand.image_url ?? null)
  const [uploading, setUploading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [status, setStatus] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  function togglePayment(method: string) {
    setPayments((prev) =>
      prev.includes(method)
        ? prev.filter((m) => m !== method)
        : [...prev, method]
    )
  }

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

  function handleCancel() {
    setName(stand.name)
    setAddress(stand.exact_address ?? '')
    setInstructions(stand.pickup_instructions ?? '')
    setPayments(stand.payment_methods?.length ? stand.payment_methods : ['cash'])
    setVenmoHandle(stand.venmo_handle ?? '')
    setImageUrl(stand.image_url ?? null)
    setError(null)
    setEditing(false)
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    if (payments.length === 0) {
      setError('Select at least one payment method.')
      return
    }

    setSaving(true)
    setError(null)
    setStatus(null)

    const supabase = createClient()
    const { error: rpcError } = await supabase.rpc('update_my_stand', {
      p_stand_id: stand.id,
      p_name: name,
      p_exact_address: address,
      p_pickup_instructions: instructions || null,
      p_payment_methods: payments,
      p_venmo_handle: payments.includes('venmo') ? venmoHandle || null : null,
      p_image_url: imageUrl,
    })

    if (rpcError) {
      setError(rpcError.message)
      setSaving(false)
    } else {
      setSaving(false)
      setEditing(false)
      setStatus('Stand settings saved!')
      onUpdated()
    }
  }

  return (
    <section className="space-y-2">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-bold uppercase tracking-wide text-stone-500">
          Stand Settings
        </h2>
        {!editing && (
          <button
            type="button"
            onClick={() => {
              setStatus(null)
              setEditing(true)
            }}
            className="text-xs font-semibold text-[#2F5233] hover:underline"
          >
            Edit
          </button>
        )}
      </div>

      {!editing ? (
        <div className="overflow-hidden rounded-xl border border-amber-900/10 bg-white shadow-[0_2px_8px_rgba(45,35,20,0.04)]">
          {stand.image_url ? (
            <div className="relative">
              <img
                src={stand.image_url}
                alt={stand.name}
                className="h-40 w-full object-cover"
              />
              <button
                type="button"
                onClick={() => {
                  setStatus(null)
                  setEditing(true)
                }}
                className="absolute bottom-2.5 right-2.5 rounded-lg bg-black/60 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur-sm hover:bg-black/75"
              >
                Change photo
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                setStatus(null)
                setEditing(true)
              }}
              className="flex w-full flex-col items-center justify-center gap-1 border-b border-dashed border-amber-900/20 bg-[#FAF7F2]/70 px-4 py-6 text-center transition hover:bg-[#FAF7F2]"
            >
              <span className="text-xl">📷</span>
              <span className="text-xs font-semibold text-[#2F5233]">
                Add a stand cover photo
              </span>
              <span className="text-[11px] text-stone-500">
                Helps neighbors spot your stand or cooler
              </span>
            </button>
          )}

          <div className="space-y-1.5 p-4 text-sm">
            <p className="font-semibold text-stone-900">{stand.name}</p>
            <p className="text-xs text-stone-600">
              <span className="font-medium text-stone-700">Address:</span>{' '}
              {stand.exact_address || 'Not set'}
            </p>
            {stand.pickup_instructions && (
              <p className="text-xs text-stone-600">
                <span className="font-medium text-stone-700">Instructions:</span>{' '}
                {stand.pickup_instructions}
              </p>
            )}
            <p className="text-xs text-stone-600">
              <span className="font-medium text-stone-700">Payment:</span>{' '}
              {(stand.payment_methods ?? ['cash']).join(', ')}
              {stand.venmo_handle ? ` (${stand.venmo_handle})` : ''}
            </p>
            {status && (
              <p className="pt-1 text-xs font-medium text-[#2F5233]">{status}</p>
            )}
          </div>
        </div>
      ) : (
        <form
          onSubmit={handleSave}
          className="space-y-3 rounded-xl border-2 border-stone-300 bg-white p-4 shadow-sm"
        >
          {error && (
            <p className="rounded-lg bg-red-100 p-2 text-xs text-red-700">{error}</p>
          )}

          <div className="space-y-2 rounded-lg border border-stone-200 bg-[#FAF7F2] p-3">
            <label className="block text-xs font-semibold text-stone-700">
              Stand Cover Photo (optional)
            </label>
            {imageUrl && (
              <img
                src={imageUrl}
                alt={name}
                className="h-32 w-full rounded-lg object-cover"
              />
            )}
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
                Remove cover photo
              </button>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-stone-700">
              Stand Name
            </label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-stone-700">
              Pickup Address
            </label>
            <input
              required
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-stone-700">
              Pickup Instructions (optional)
            </label>
            <textarea
              rows={2}
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-stone-700">
              Accepted Payment Methods
            </label>
            <div className="flex gap-2">
              {PAYMENT_OPTIONS.map((opt) => {
                const active = payments.includes(opt.value)
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => togglePayment(opt.value)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      active
                        ? 'bg-[#2F5233] text-white'
                        : 'border border-stone-300 bg-[#FAF7F2] text-stone-700'
                    }`}
                  >
                    {opt.label}
                  </button>
                )
              })}
            </div>
          </div>

          {payments.includes('venmo') && (
            <div>
              <label className="mb-1 block text-xs font-semibold text-stone-700">
                Venmo Handle
              </label>
              <input
                value={venmoHandle}
                onChange={(e) => setVenmoHandle(e.target.value)}
                placeholder="@your-handle"
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
              />
            </div>
          )}

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={handleCancel}
              className="rounded-lg border border-stone-300 px-3 py-1.5 text-xs font-semibold text-stone-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || uploading}
              className="rounded-lg bg-[#2F5233] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#244027] disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      )}
    </section>
  )
}
