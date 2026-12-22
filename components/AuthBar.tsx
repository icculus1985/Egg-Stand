'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase'
import type { User } from '@supabase/supabase-js'

export default function AuthBar({ onUserChange }: { onUserChange?: (user: User | null) => void }) {
  const [user, setUser] = useState<User | null>(null)
  const [mode, setMode] = useState<'login' | 'signup'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [status, setStatus] = useState<string | null>(null)
  const [isError, setIsError] = useState(false)
  const [submitting, setSubmitting] = useState(false)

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

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSubmitting(true)
    setStatus(null)
    setIsError(false)

    const supabase = createClient()
    const { error } =
      mode === 'login'
        ? await supabase.auth.signInWithPassword({ email, password })
        : await supabase.auth.signUp({ email, password })

    if (error) {
      setIsError(true)
      setStatus(error.message)
    } else if (mode === 'signup') {
      setStatus('Account created! You are now signed in.')
    }
    setSubmitting(false)
  }

  async function handleSignOut() {
    const supabase = createClient()
    await supabase.auth.signOut()
  }

  if (user) {
    return (
      <div className="flex items-center justify-between rounded-xl border border-amber-900/10 bg-white shadow-[0_2px_8px_rgba(45,35,20,0.04)] px-3 py-2 text-xs text-stone-600">
        <span className="truncate">
          Signed in as <strong>{user.email}</strong>
        </span>
        <button onClick={handleSignOut} className="ml-2 shrink-0 font-semibold text-stone-900 underline">
          Sign out
        </button>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-2 rounded-xl border border-amber-900/10 bg-white shadow-[0_2px_8px_rgba(45,35,20,0.04)] p-3">
      <div className="flex gap-2">
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Email"
          className="w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
        />
        <input
          type="password"
          required
          minLength={6}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Password"
          className="w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
        />
      </div>

      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => {
            setMode(mode === 'login' ? 'signup' : 'login')
            setStatus(null)
          }}
          className="text-xs font-medium text-stone-600 underline"
        >
          {mode === 'login' ? 'Need an account? Sign up' : 'Have an account? Log in'}
        </button>
        <button
          type="submit"
          disabled={submitting}
          className="shrink-0 rounded-lg bg-[#2F5233] hover:bg-[#244027] px-4 py-1.5 text-sm font-medium text-white disabled:opacity-50"
        >
          {submitting ? 'Working...' : mode === 'login' ? 'Log in' : 'Sign up'}
        </button>
      </div>

      {status && (
        <p className={`text-xs ${isError ? 'text-red-600' : 'text-[#2F5233]'}`}>{status}</p>
      )}
    </form>
  )
}