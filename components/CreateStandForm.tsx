'use client'

import { useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase'

const PAYMENT_OPTIONS = [
  { value: 'cash', label: 'Cash' },
  { value: 'venmo', label: 'Venmo' },
  { value: 'zelle', label: 'Zelle' },
]

export default function CreateStandForm({
  onCreated,
}: {
  onCreated: () => void
}) {
  const [name, setName] = useState('')
  const [address, setAddress] = useState('')
  const [instructions, setInstructions] = useState('')
  const [payments, setPayments] = useState<string[]>(['cash'])
  const [venmoHandle, setVenmoHandle] = useState('')
  const [agreedTerms, setAgreedTerms] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  function togglePayment(method: string) {
    setPayments((prev) =>
      prev.includes(method)
        ? prev.filter((m) => m !== method)
        : [...prev, method]
    )
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (payments.length === 0) {
      setError('Select at least one payment method.')
      return
    }
    if (!agreedTerms) {
      setError('Please confirm seller compliance and Terms of Service.')
      return
    }

    setSaving(true)
    setError(null)
    const supabase = createClient()
    const { error: rpcError } = await supabase.rpc('create_my_stand', {
      p_name: name,
      p_exact_address: address,
      p_pickup_instructions: instructions || null,
      p_payment_methods: payments,
      p_venmo_handle: payments.includes('venmo') ? venmoHandle || null : null,
    })

    if (rpcError) {
      setError(rpcError.message)
      setSaving(false)
    } else {
      onCreated()
    }
  }

  return (
    <section className="space-y-3 rounded-2xl border border-amber-900/10 bg-white shadow-[0_2px_8px_rgba(45,35,20,0.04)] p-5 shadow-sm">
      <div>
        <h2 className="text-lg font-bold text-stone-900">Create Your Stand</h2>
        <p className="text-xs text-stone-500">
          Set up your farm stand in 60 seconds. Your exact address is only shared after a buyer reserves.
        </p>
      </div>

      {error && (
        <div className="rounded-lg bg-red-100 p-3 text-xs text-red-800">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-3">
        <div>
          <label className="mb-1 block text-xs font-semibold text-stone-700">
            Stand Name
          </label>
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Maple Lane Coop"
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
            placeholder="e.g. 123 Maple Lane"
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
            placeholder="e.g. Blue cooler by the red barn. Cash box is inside."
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
                      ? 'bg-[#2F5233] hover:bg-[#244027] text-white'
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

        <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-stone-200 bg-[#FAF7F2] p-3 text-xs text-stone-700">
          <input
            type="checkbox"
            required
            checked={agreedTerms}
            onChange={(e) => setAgreedTerms(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-stone-300 accent-[#2F5233]"
          />
          <span>
            I agree to the{' '}
            <Link
              href="/terms"
              target="_blank"
              className="font-semibold text-[#2F5233] underline"
            >
              Terms of Service
            </Link>{' '}
            and confirm my stand complies with applicable Illinois cottage food, egg, and local farm-stand rules.
          </span>
        </label>

        <button
          type="submit"
          disabled={saving}
          className="w-full rounded-xl bg-[#2F5233] hover:bg-[#244027] py-2.5 text-sm font-semibold text-white active:scale-95 disabled:opacity-50"
        >
          {saving ? 'Creating Stand...' : 'Create Stand'}
        </button>
      </form>
    </section>
  )
}
