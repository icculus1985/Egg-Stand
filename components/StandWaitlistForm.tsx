'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase'

type StandWaitlistFormProps = {
  standId: string
  standName: string
}

export default function StandWaitlistForm({
  standId,
  standName,
}: StandWaitlistFormProps) {
  const [email, setEmail] = useState('')
  const [userId, setUserId] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [status, setStatus] = useState<'idle' | 'joined' | 'already_joined'>('idle')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const supabase = createClient()
    supabase.auth.getUser().then(({ data }) => {
      if (data.user) {
        setUserId(data.user.id)
        if (data.user.email) {
          setEmail(data.user.email)
        }
      }
    })
  }, [])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)

    const trimmed = email.trim().toLowerCase()
    if (!trimmed || !trimmed.includes('@')) {
      setError('Please enter a valid email address.')
      return
    }

    setSubmitting(true)
    const supabase = createClient()

    const { error: insertErr } = await supabase.from('stand_waitlist').insert({
      stand_id: standId,
      email: trimmed,
      user_id: userId,
    })

    setSubmitting(false)

    if (insertErr) {
      if (insertErr.code === '23505') {
        setStatus('already_joined')
        return
      }
      setError('Something went wrong. Please try again in a moment.')
      return
    }

    setStatus('joined')
  }

  if (status === 'joined' || status === 'already_joined') {
    return (
      <div className="rounded-2xl border border-[#2F5233]/20 bg-[#FAF7F2] p-5 text-center">
        <p className="text-sm font-semibold text-[#2F5233]">
          {status === 'already_joined'
            ? `You're already on the list for ${standName}.`
            : `You're on the list for ${standName}!`}
        </p>
        <p className="mt-1 text-xs text-stone-600">
          We&apos;ll email <span className="font-medium">{email.trim()}</span> when fresh items are back.
        </p>
      </div>
    )
  }

  return (
    <div className="rounded-2xl border border-stone-200 bg-[#FAF7F2] p-5">
      <h3 className="text-base font-semibold text-stone-900">
        Notify me when {standName} reopens
      </h3>
      <p className="mt-1 text-sm text-stone-600">
        No items are available right now. Drop your email and get a heads-up when this stand restocks.
      </p>

      <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-2.5 sm:flex-row">
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          aria-label="Email address"
          className="flex-1 rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-[#2F5233] focus:outline-none focus:ring-2 focus:ring-[#2F5233]/20"
        />
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center justify-center rounded-xl bg-[#2F5233] px-5 py-2.5 text-sm font-medium text-white transition hover:bg-[#244028] disabled:opacity-60"
        >
          {submitting ? 'Saving...' : 'Notify Me'}
        </button>
      </form>

      {error && <p className="mt-2 text-xs text-red-600">{error}</p>}
    </div>
  )
}
