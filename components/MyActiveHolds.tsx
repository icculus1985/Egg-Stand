'use client'

import { useCallback, useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase'

type ActiveHold = {
  reservation_id: string
  item_title: string
  quantity: number
  unit: string
  total_price_cents: number
  expires_at: string
  stand_name: string
  exact_address: string
  pickup_instructions: string | null
  payment_methods: string[]
  venmo_handle: string | null
}

export default function MyActiveHolds({
  refreshKey,
  onCancelled,
}: {
  refreshKey: number
  onCancelled: () => void
}) {
  const [holds, setHolds] = useState<ActiveHold[]>([])
  const [cancellingId, setCancellingId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const loadHolds = useCallback(async () => {
    const supabase = createClient()
    const { data: userData } = await supabase.auth.getUser()
    if (!userData.user) {
      setHolds([])
      return
    }

    const { data, error: rpcError } = await supabase.rpc('get_my_active_holds')
    if (rpcError) setError(rpcError.message)
    else setHolds((data as ActiveHold[]) ?? [])
  }, [])

  useEffect(() => {
    loadHolds()
  }, [loadHolds, refreshKey])

  useEffect(() => {
    const supabase = createClient()
    const { data: authSub } = supabase.auth.onAuthStateChange(() => {
      loadHolds()
    })

    const channel = supabase
      .channel('buyer-holds-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'reservations' }, loadHolds)
      .subscribe()

    return () => {
      authSub.subscription.unsubscribe()
      supabase.removeChannel(channel)
    }
  }, [loadHolds])

  async function handleCancel(reservationId: string) {
    setCancellingId(reservationId)
    setError(null)
    const supabase = createClient()
    const { error: rpcError } = await supabase.rpc('cancel_my_reservation', {
      p_reservation_id: reservationId,
    })

    if (rpcError) {
      setError(rpcError.message)
    } else {
      await loadHolds()
      onCancelled()
    }
    setCancellingId(null)
  }

  if (holds.length === 0 && !error) return null

  return (
    <section className="space-y-2">
      <h2 className="text-xs font-bold uppercase tracking-wide text-emerald-800">
        My Active Holds ({holds.length})
      </h2>

      {error && (
        <p className="rounded-lg bg-red-100 p-2 text-xs text-red-700">{error}</p>
      )}

      {holds.map((hold) => (
        <div
          key={hold.reservation_id}
          className="space-y-2 rounded-2xl border-2 border-[#2F5233]/40 bg-[#F2F7F2] p-4 shadow-sm"
        >
          <div className="flex items-start justify-between gap-2">
            <p className="text-sm text-emerald-950">
              Holding <strong>{hold.quantity} {hold.unit}</strong> of{' '}
              <strong>{hold.item_title}</strong> ($
              {(hold.total_price_cents / 100).toFixed(2)}) at{' '}
              <strong>{hold.stand_name}</strong>
            </p>
            <button
              type="button"
              onClick={() => handleCancel(hold.reservation_id)}
              disabled={cancellingId === hold.reservation_id}
              className="shrink-0 rounded-lg border border-red-200 bg-white px-2.5 py-1 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
            >
              {cancellingId === hold.reservation_id ? 'Cancelling...' : 'Cancel Hold'}
            </button>
          </div>

          <div className="space-y-1 rounded-xl border border-emerald-200 bg-white p-3 text-sm">
            <p>
              <span className="font-semibold">Pickup Address:</span> {hold.exact_address}
            </p>
            {hold.pickup_instructions && (
              <p>
                <span className="font-semibold">Instructions:</span> {hold.pickup_instructions}
              </p>
            )}
            <p>
              <span className="font-semibold">Payment:</span> {hold.payment_methods.join(', ')}
              {hold.venmo_handle ? ` (${hold.venmo_handle})` : ''}
            </p>
            <p className="pt-1 text-xs text-stone-500">
              Hold expires at{' '}
              {new Date(hold.expires_at).toLocaleTimeString([], {
                hour: 'numeric',
                minute: '2-digit',
              })}
            </p>
          </div>
        </div>
      ))}
    </section>
  )
}
