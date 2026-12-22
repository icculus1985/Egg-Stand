'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase'

export type NearbyStand = {
  id: string
  name: string
  distance_miles: number
  available_count: number
  approx_lat: number | null
  approx_lng: number | null
}

export type RadiusSearchState = {
  stands: NearbyStand[]
  center: { lat: number; lng: number }
  radiusMiles: number
}

const RADII = [5, 10, 15, 25]

export default function RadiusSearchBar({
  onResults,
}: {
  onResults: (state: RadiusSearchState | null) => void
}) {
  const [radius, setRadius] = useState(10)
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function runSearch(lat: number, lng: number, miles: number) {
    setLoading(true)
    setError(null)
    const supabase = createClient()
    const { data, error: rpcError } = await supabase.rpc('get_nearby_stands', {
      user_lat: lat,
      user_long: lng,
      radius_miles: miles,
    })

    if (rpcError) {
      setError(rpcError.message)
      onResults(null)
    } else {
      onResults({
        stands: (data as NearbyStand[]) ?? [],
        center: { lat, lng },
        radiusMiles: miles,
      })
    }
    setLoading(false)
  }

  function handleLocate(nextRadius = radius) {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by your browser.')
      return
    }
    setLoading(true)
    setError(null)

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude
        const lng = pos.coords.longitude
        setCoords({ lat, lng })
        runSearch(lat, lng, nextRadius)
      },
      () => {
        setError('Location access denied. Enable location to filter by distance.')
        setLoading(false)
      }
    )
  }

  function handleRadiusChange(nextRadius: number) {
    setRadius(nextRadius)
    if (coords) {
      runSearch(coords.lat, coords.lng, nextRadius)
    } else {
      handleLocate(nextRadius)
    }
  }

  function handleClear() {
    setCoords(null)
    setError(null)
    onResults(null)
  }

  return (
    <div className="space-y-2 rounded-xl border border-amber-900/10 bg-white shadow-[0_2px_8px_rgba(45,35,20,0.04)] p-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-wide text-stone-500">
          Distance Filter
        </span>
        {coords ? (
          <button
            type="button"
            onClick={handleClear}
            className="text-xs font-medium text-stone-500 underline"
          >
            Show all stands
          </button>
        ) : (
          <button
            type="button"
            onClick={() => handleLocate(radius)}
            disabled={loading}
            className="rounded-lg bg-[#2F5233] hover:bg-[#244027] px-3 py-1 text-xs font-semibold text-white disabled:opacity-50"
          >
            {loading ? 'Locating...' : 'Use my location'}
          </button>
        )}
      </div>

      <div className="grid grid-cols-4 gap-1.5">
        {RADII.map((miles) => (
          <button
            key={miles}
            type="button"
            onClick={() => handleRadiusChange(miles)}
            disabled={loading}
            className={`rounded-lg py-1.5 text-xs font-semibold transition ${
              coords && radius === miles
                ? 'bg-[#2F5233] hover:bg-[#244027] text-white'
                : 'border border-stone-200 bg-[#FAF7F2] text-stone-700 hover:bg-stone-100'
            }`}
          >
            {miles} mi
          </button>
        ))}
      </div>

      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  )
}
