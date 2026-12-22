'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase'

export default function StandLocationCard({ standId }: { standId: string }) {
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null)
  const [saving, setSaving] = useState(false)
  const [status, setStatus] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function fetchLocation() {
      const supabase = createClient()
      const { data } = await supabase.rpc('get_my_stand_location', {
        p_stand_id: standId,
      })
      if (data && data.length > 0) {
        setCoords({ lat: data[0].lat, lng: data[0].lng })
      }
    }
    fetchLocation()
  }, [standId])

  function handleUseCurrentLocation() {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by your browser.')
      return
    }
    setSaving(true)
    setError(null)
    setStatus(null)

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude
        const lng = pos.coords.longitude
        const supabase = createClient()
        const { error: rpcError } = await supabase.rpc('update_stand_location', {
          p_stand_id: standId,
          p_lat: lat,
          p_lng: lng,
        })

        if (rpcError) {
          setError(rpcError.message)
        } else {
          setCoords({ lat, lng })
          setStatus('Stand location saved!')
        }
        setSaving(false)
      },
      () => {
        setError('Location access denied. Enable location to set your stand pin.')
        setSaving(false)
      }
    )
  }

  return (
    <section className="space-y-2">
      <h2 className="text-sm font-bold uppercase tracking-wide text-stone-500">
        Stand Location
      </h2>
      <div className="space-y-3 rounded-xl border border-amber-900/10 bg-white shadow-[0_2px_8px_rgba(45,35,20,0.04)] p-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-sm font-semibold text-stone-800">
              {coords ? 'Location set' : 'Location not set'}
            </p>
            <p className="text-xs text-stone-500">
              {coords
                ? `${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)}`
                : 'Set your pin so nearby buyers can find your stand.'}
            </p>
          </div>
          <button
            type="button"
            onClick={handleUseCurrentLocation}
            disabled={saving}
            className="shrink-0 rounded-lg bg-[#2F5233] hover:bg-[#244027] px-3 py-2 text-xs font-semibold text-white active:scale-95 disabled:opacity-50"
          >
            {saving ? 'Saving...' : coords ? 'Update Pin' : 'Use Current Location'}
          </button>
        </div>

        <p className="text-[11px] text-stone-500">
          Buyers only see a ~0.5 mile shaded area on the map. Your exact address is only shared after they reserve.
        </p>

        {status && <p className="text-xs font-medium text-[#2F5233]">{status}</p>}
        {error && <p className="text-xs text-red-600">{error}</p>}
      </div>
    </section>
  )
}
