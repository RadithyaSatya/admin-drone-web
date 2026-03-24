import { useEffect } from 'react'
import { CircleMarker, MapContainer, TileLayer, useMap, useMapEvents } from 'react-leaflet'
import type { LeafletMouseEvent } from 'leaflet'

type SatelliteLocationMapProps = {
  latitude: number | null
  longitude: number | null
  onChange?: (latitude: number, longitude: number) => void
  heightClassName?: string
}

const DEFAULT_CENTER: [number, number] = [-6.2, 106.816666]
const SATELLITE_TILE_URL =
  'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'
const LABEL_TILE_URL =
  'https://services.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}'
const ATTRIBUTION =
  'Tiles © Esri'

function MapViewSync({
  latitude,
  longitude,
}: {
  latitude: number | null
  longitude: number | null
}) {
  const map = useMap()

  useEffect(() => {
    if (latitude == null || longitude == null) {
      return
    }

    const currentCenter = map.getCenter()
    const nextLat = Number(latitude.toFixed(6))
    const nextLng = Number(longitude.toFixed(6))

    if (
      Number(currentCenter.lat.toFixed(6)) !== nextLat ||
      Number(currentCenter.lng.toFixed(6)) !== nextLng
    ) {
      map.setView([latitude, longitude], Math.max(map.getZoom(), 15))
    }
  }, [latitude, longitude, map])

  return null
}

function ClickHandler({
  onChange,
}: {
  onChange?: (latitude: number, longitude: number) => void
}) {
  useMapEvents({
    click(event: LeafletMouseEvent) {
      onChange?.(event.latlng.lat, event.latlng.lng)
    },
  })

  return null
}

export default function SatelliteLocationMap({
  latitude,
  longitude,
  onChange,
  heightClassName = 'h-72',
}: SatelliteLocationMapProps) {
  const position =
    latitude != null && longitude != null
      ? ([latitude, longitude] as [number, number])
      : null

  return (
    <div className={`overflow-hidden rounded-[24px] border border-white/10 ${heightClassName}`}>
      <MapContainer
        center={position ?? DEFAULT_CENTER}
        zoom={position ? 15 : 6}
        scrollWheelZoom
        className="h-full w-full"
      >
        <TileLayer attribution={ATTRIBUTION} url={SATELLITE_TILE_URL} />
        <TileLayer attribution={ATTRIBUTION} url={LABEL_TILE_URL} opacity={0.9} />
        <MapViewSync latitude={latitude} longitude={longitude} />
        <ClickHandler onChange={onChange} />
        {position ? (
          <CircleMarker
            center={position}
            radius={9}
            pathOptions={{
              color: '#0f172a',
              weight: 2,
              fillColor: '#38bdf8',
              fillOpacity: 1,
            }}
          />
        ) : null}
      </MapContainer>
    </div>
  )
}
