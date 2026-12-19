import { useEffect, useRef, useState } from 'react'
import { Circle, MapContainer, Marker, Popup, TileLayer, useMap, useMapEvents } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { INDIA_CENTER } from '../utils/mapConstants.js'

const PRIORITY = { HIGH: '#dc2626', MEDIUM: '#f59e0b', LOW: '#16a34a' }
const GRID_SIZE = 54

function validCoordinates(latitude, longitude) {
  if (latitude == null || longitude == null || latitude === '' || longitude === '') return false
  const lat = Number(latitude)
  const lng = Number(longitude)
  return Number.isFinite(lat) && lat >= -90 && lat <= 90
    && Number.isFinite(lng) && lng >= -180 && lng <= 180
}

function marker(color, kind = 'incident') {
  const gps = kind === 'gps'
  const high = !gps && color === PRIORITY.HIGH
  return L.divIcon({
    className: `aqua-marker ${gps ? 'aqua-gps-marker' : ''} ${high ? 'marker-high' : ''}`,
    html: gps
      ? '<span class="gps-dot"></span>'
      : `<span class="marker-drop" style="--marker:${color}"></span>`,
    iconSize: gps ? [24, 24] : [28, 36],
    iconAnchor: gps ? [12, 12] : [14, 34]
  })
}

function incidentColor(issue) {
  if (String(issue.status).toUpperCase() === 'CLOSED') return '#64748b'
  return PRIORITY[String(issue.priorityLevel).toUpperCase()] || '#64748b'
}

function LocationClick({ onPick }) {
  useMapEvents({
    click: event => onPick(event.latlng.lat, event.latlng.lng)
  })
  return null
}

function Recenter({ position, zoom }) {
  const map = useMap()
  const latitude = position?.[0]
  const longitude = position?.[1]
  useEffect(() => {
    if (latitude != null && longitude != null) {
      map.flyTo([latitude, longitude], zoom || map.getZoom(), { duration: 0.4 })
    }
  }, [latitude, longitude, map, zoom])
  return null
}

function GpsRecenter({ location, recenterKey, following }) {
  const map = useMap()
  const previousRecenterKey = useRef(recenterKey)
  useEffect(() => {
    const explicitRecenter = recenterKey !== previousRecenterKey.current
    if (location && (following || explicitRecenter)) {
      map.flyTo([location.latitude, location.longitude],
        Math.max(map.getZoom(), 15), { duration: 0.45 })
    }
    previousRecenterKey.current = recenterKey
  }, [following, location, map, recenterKey])
  return null
}

function MapResizeObserver() {
  const map = useMap()
  useEffect(() => {
    let frame = 0
    const invalidate = () => {
      if (frame) window.cancelAnimationFrame(frame)
      frame = window.requestAnimationFrame(() => {
        map.invalidateSize({ pan: false })
        frame = 0
      })
    }
    const observer = typeof ResizeObserver === 'undefined'
      ? null : new ResizeObserver(invalidate)
    if (observer) observer.observe(map.getContainer())
    window.addEventListener('resize', invalidate)
    invalidate()
    return () => {
      if (observer) observer.disconnect()
      window.removeEventListener('resize', invalidate)
      if (frame) window.cancelAnimationFrame(frame)
    }
  }, [map])
  return null
}

function FitInitialMarkers({ markers }) {
  const map = useMap()
  const fitted = useRef(false)
  useEffect(() => {
    if (fitted.current || !markers.length) return
    const points = markers
      .filter(issue => validCoordinates(issue.latitude, issue.longitude))
      .map(issue => [Number(issue.latitude), Number(issue.longitude)])
    if (!points.length) return
    if (points.length === 1) map.setView(points[0], Math.max(map.getZoom(), 14))
    else map.fitBounds(points, { padding: [35, 35], maxZoom: 14 })
    fitted.current = true
  }, [map, markers])
  return null
}

function ResetMap({ resetKey, fallbackCenter, zoom }) {
  const map = useMap()
  useEffect(() => {
    if (resetKey) map.setView(fallbackCenter, zoom)
  }, [fallbackCenter, map, resetKey, zoom])
  return null
}

function MapStatus({ value }) {
  const status = String(value || 'OPEN').toUpperCase()
  const labels = {
    OPEN: 'Submitted',
    ASSIGNED: 'Assigned',
    IN_PROGRESS: 'In Progress',
    PENDING_VERIFICATION: 'Under Review',
    CLOSED: 'Closed',
    DUPLICATE: 'Duplicate',
    VERIFICATION_FAILED: 'Needs Follow-up'
  }
  return <span className={`status-pill status-${status.toLowerCase()}`}>
    {labels[status] || status.replaceAll('_', ' ')}
  </span>
}

function PriorityBreakdown({ issue }) {
  const components = [
    ['Category', issue.categoryScore, 30],
    ['Description severity', issue.descriptionSeverityScore, 25],
    ['Location sensitivity', issue.locationSensitivityScore, 20],
    ['Waiting time', issue.timeElapsedScore, 15],
    ['Confirmed duplicates', issue.confirmedDuplicateScore, 10]
  ]
  return <div className="map-priority-analysis">
    <strong>{issue.priorityScore ?? '—'}/100 · {issue.priorityLevel || 'Priority pending'}</strong>
    <div>{components.map(([label, score, maximum]) =>
      <span key={label}>{label}: {score ?? '—'}/{maximum}</span>)}</div>
    {issue.locationSensitivityEstimated && <small>
      Address/landmark estimate; facility proximity is not verified.
    </small>}
    {issue.priorityReason && <small>{issue.priorityReason}</small>}
  </div>
}

function IncidentPopup({ issue, onViewIssue, onAssignIssue }) {
  return <div className="map-popup">
    <strong>{issue.title || 'Water issue'}</strong>
    <span>AN-{issue.id} · {issue.category || 'Issue'}</span>
    {issue.address && <small>{issue.address}</small>}
    {issue.landmark && <small>Landmark: {issue.landmark}</small>}
    {issue.latitude != null && issue.longitude != null
      && <small>{Number(issue.latitude).toFixed(6)}, {Number(issue.longitude).toFixed(6)}</small>}
    <PriorityBreakdown issue={issue} />
    <MapStatus value={issue.status} />
    {issue.technicianName && <small>Technician: {issue.technicianName}</small>}
    {issue.confirmedDuplicateCount > 0
      && <small>{issue.confirmedDuplicateCount} linked duplicate reports</small>}
    {issue.reportedAt && <small>Reported: {new Date(issue.reportedAt).toLocaleString()}</small>}
    <div className="map-popup-actions">
      {onViewIssue && <button onClick={() => onViewIssue(issue)}>View Details</button>}
      {onAssignIssue && issue.status === 'OPEN'
        && <button onClick={() => onAssignIssue(issue)}>Assign Technician</button>}
    </div>
  </div>
}

function IncidentMarkers({ markers, onViewIssue, onAssignIssue }) {
  const map = useMap()
  const [, setRevision] = useState(0)
  useMapEvents({
    moveend: () => setRevision(value => value + 1),
    zoomend: () => setRevision(value => value + 1)
  })
  const buckets = new Map()
  markers
    .filter(issue => issue && validCoordinates(issue.latitude, issue.longitude)
      && !issue.canonicalIssue
      && String(issue.status).toUpperCase() !== 'DUPLICATE')
    .forEach(issue => {
      const point = map.latLngToContainerPoint([
        Number(issue.latitude), Number(issue.longitude)
      ])
      const key = `${Math.floor(point.x / GRID_SIZE)}:${Math.floor(point.y / GRID_SIZE)}`
      if (!buckets.has(key)) buckets.set(key, [])
      buckets.get(key).push(issue)
    })
  const groups = [...buckets.values()]

  return groups.map(group => {
    if (group.length === 1) {
      const issue = group[0]
      return <Marker key={issue.id}
        position={[Number(issue.latitude), Number(issue.longitude)]}
        icon={marker(incidentColor(issue))}>
        <Popup><IncidentPopup issue={issue}
          onViewIssue={onViewIssue} onAssignIssue={onAssignIssue} /></Popup>
      </Marker>
    }

    const center = group.reduce((sum, issue) => [
      sum[0] + Number(issue.latitude) / group.length,
      sum[1] + Number(issue.longitude) / group.length
    ], [0, 0])
    const counts = group.reduce((total, issue) => {
      const level = String(issue.priorityLevel).toUpperCase()
      if (total[level] !== undefined
          && String(issue.status).toUpperCase() !== 'CLOSED') {
        total[level] += 1
      }
      return total
    }, { HIGH: 0, MEDIUM: 0, LOW: 0 })
    const icon = L.divIcon({
      className: 'aqua-cluster',
      html: `<span class="cluster-count">${group.length}</span>`
        + `<span class="cluster-priorities"><i class="cluster-high">${counts.HIGH}</i>`
        + `<i class="cluster-medium">${counts.MEDIUM}</i>`
        + `<i class="cluster-low">${counts.LOW}</i></span>`,
      iconSize: [58, 58],
      iconAnchor: [29, 29]
    })
    return <Marker key={group.map(issue => issue.id).sort().join('-')}
      position={center} icon={icon}>
      <Popup minWidth={230}>
        <div className="map-cluster-popup">
          <strong>{group.length} nearby incidents</strong>
          {group.map(issue => <article key={issue.id}>
            <div><b>AN-{issue.id} · {issue.priorityLevel || '—'}</b>
              <span>{issue.title || issue.category || 'Water issue'}</span>
              <small>{issue.address || 'Address not provided'} · {issue.status}</small>
            </div>
            <div className="map-popup-actions">
              {onViewIssue && <button onClick={() => onViewIssue(issue)}>Details</button>}
              {onAssignIssue && issue.status === 'OPEN'
                && <button onClick={() => onAssignIssue(issue)}>Assign</button>}
            </div>
          </article>)}
        </div>
      </Popup>
    </Marker>
  })
}

export default function MapCanvas({
  position,
  positionZoom,
  positionAccuracy,
  currentLocation,
  currentLocationAccuracy,
  gpsRecenterKey = 0,
  following = false,
  onPick,
  onViewIssue,
  onAssignIssue,
  height = 290,
  zoom = 13,
  markers = [],
  fallbackCenter = INDIA_CENTER,
  resetKey
}) {
  const safeMarkers = Array.isArray(markers) ? markers : []
  const safePosition = Array.isArray(position) && validCoordinates(position[0], position[1])
    ? [Number(position[0]), Number(position[1])] : null
  const safeFallbackCenter = Array.isArray(fallbackCenter)
    && validCoordinates(fallbackCenter[0], fallbackCenter[1])
    ? [Number(fallbackCenter[0]), Number(fallbackCenter[1])] : INDIA_CENTER
  return <div className="map-frame" style={{ height }}>
    <MapContainer center={safePosition || safeFallbackCenter} zoom={zoom} scrollWheelZoom>
      <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
      <MapResizeObserver />
      {safePosition && <Recenter position={safePosition} zoom={positionZoom} />}
      <GpsRecenter location={currentLocation} recenterKey={gpsRecenterKey}
        following={following} />
      <ResetMap resetKey={resetKey} fallbackCenter={safeFallbackCenter} zoom={zoom} />
      <FitInitialMarkers markers={safeMarkers} />
      {onPick && <LocationClick onPick={onPick} />}
      {currentLocation && currentLocationAccuracy != null
        && <Circle center={[currentLocation.latitude, currentLocation.longitude]}
          radius={currentLocationAccuracy}
          pathOptions={{ color: '#2563eb', fillColor: '#2563eb',
            fillOpacity: 0.12, weight: 1.5 }} />}
      {safePosition && positionAccuracy != null
        && <Circle center={safePosition} radius={positionAccuracy}
          pathOptions={{ color: '#06b6d4', fillColor: '#06b6d4',
            fillOpacity: 0.1, weight: 1 }} />}
      {currentLocation && <Marker
        position={[currentLocation.latitude, currentLocation.longitude]}
        icon={marker('#2563eb', 'gps')}>
        <Popup><div className="map-popup"><strong>My Current Location</strong>
          <span>Accuracy: about {Math.round(currentLocation.accuracy)} m</span>
          <small>Captured {new Date(currentLocation.timestamp).toLocaleString()}</small>
        </div></Popup>
      </Marker>}
      {safePosition && <Marker draggable={Boolean(onPick)} position={safePosition}
        icon={marker('#06b6d4')}
        eventHandlers={onPick ? { dragend: event => {
          const point = event.target.getLatLng()
          onPick(point.lat, point.lng)
        } } : undefined} />}
      <IncidentMarkers markers={safeMarkers}
        onViewIssue={onViewIssue} onAssignIssue={onAssignIssue} />
    </MapContainer>
  </div>
}
