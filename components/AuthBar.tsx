'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase'
import type { User } from '@supabase/supabase-js'

export default function AuthBar({ onUserChange }: { onUserChange?: (user: User | null) => void }) {
  const [user, setUser] = useState<User | null>(null)
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState<string | null>(null)
  const [sending, setSending] = useState(false)

  useEffect(() => {
    const supabase = createClient()
    supabase.auth.getUser().then(({ data }) => {
      setUser(data.user ?? null)
      onUserChange?.(data.user ?? null)
    })

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      const nextUser = session?.user ?? null
      setUser(nextUser)
      onUserChange?.(nextUser)
    })

    return () => listener.subscription.unsubscribe()
  }, [onUserChange])

  async function handleSendLink(e: React.FormEvent) {
    e.preventDefault()
    setSending(true)
    setStatus(null)
    const supabase = createClient()
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: window.location.href },
    })
    setStatus(error ? error.message : 'Magic link sent! Check your email.')
    setSending(false)
  }

  async function handleSignOut() {
    const supabase = createClient()
    await supabase.auth.signOut()
  }

  if (user) {
    return (
      <div className="flex items-center justify-between rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs text-stone-600">
        <span className="truncate">Signed in as <strong>{user.email}</strong></span>
        <button onClick={handleSignOut} className="ml-2 shrink-0 font-semibold text-stone-900 underline">
          Sign out
        </button>
      </div>
    )
  }

  return (
    <form onSubmit={handleSendLink} className="space-y-2 rounded-xl border border-stone-200 bg-white p-3">
      <div className="flex gap-2">
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Enter email for magic login link"
          className="w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
        />
        <button
          type="submit"
          disabled={sending}
          className="shrink-0 rounded-lg bg-stone-900 px-3 py-1.5 text-sm font-medium text-white disabled:opacity-50"
        >
          {sending ? 'Sending...' : 'Log in'}
        </button>
      </div>
      {status && <p className="text-xs text-emerald-700">{status}</p>}
    </form>
  )
}
