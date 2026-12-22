'use client'

import { useEffect, useRef } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import type { NearbyStand } from './RadiusSearchBar'

export default function NearbyStandsMap({
  center,
  radiusMiles,
  stands,
}: {
  center: { lat: number; lng: number }
  radiusMiles: number
  stands: NearbyStand[]
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<L.Map | null>(null)
  const layerRef = useRef<L.LayerGroup | null>(null)

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return

    const map = L.map(containerRef.current, {
      center: [center.lat, center.lng],
      zoom: 11,
      scrollWheelZoom: false,
    })

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map)

    mapRef.current = map
    layerRef.current = L.layerGroup().addTo(map)

    return () => {
      map.remove()
      mapRef.current = null
      layerRef.current = null
    }
  }, [])

  useEffect(() => {
    const map = mapRef.current
    const layer = layerRef.current
    if (!map || !layer) return

    layer.clearLayers()

    // Search radius ring centered on buyer
    const radiusRing = L.circle([center.lat, center.lng], {
      radius: radiusMiles * 1609.344,
      color: '#059669',
      weight: 1.5,
      dashArray: '6 6',
      fillColor: '#059669',
      fillOpacity: 0.04,
    }).addTo(layer)

    // Buyer's current location dot
    L.circleMarker([center.lat, center.lng], {
      radius: 7,
      color: '#ffffff',
      weight: 2,
      fillColor: '#2563eb',
      fillOpacity: 1,
    })
      .bindPopup('<strong>You are here</strong>')
      .addTo(layer)

    // General area circle (~0.5 mi) for each nearby stand
    stands.forEach((stand) => {
      if (stand.approx_lat == null || stand.approx_lng == null) return
      L.circle([stand.approx_lat, stand.approx_lng], {
        radius: 800,
        color: '#059669',
        weight: 2,
        fillColor: '#10b981',
        fillOpacity: 0.28,
      })
        .bindPopup(
          `<strong>${stand.name}</strong><br/>${stand.distance_miles} mi away · ${stand.available_count} available<br/><span style="font-size:11px;color:#57534e">General area shown until reserved</span>`
        )
        .addTo(layer)
    })

    map.fitBounds(radiusRing.getBounds(), { padding: [16, 16] })
  }, [center, radiusMiles, stands])

  return (
    <div className="overflow-hidden rounded-xl border border-amber-900/10 bg-white shadow-[0_2px_8px_rgba(45,35,20,0.04)] shadow-sm">
      <div ref={containerRef} className="h-64 w-full" />
      <p className="border-t border-stone-100 px-3 py-1.5 text-[11px] text-stone-500">
        Shaded circles show general stand areas. Exact pickup address unlocks after reserving.
      </p>
    </div>
  )
}
