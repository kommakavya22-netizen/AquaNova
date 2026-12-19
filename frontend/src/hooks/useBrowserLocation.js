import { useCallback, useEffect, useRef, useState } from 'react'

const GPS_OPTIONS = {
  enableHighAccuracy: true,
  maximumAge: 5000,
  timeout: 15000
}

function locationError(error) {
  if (error?.code === 1) {
    return 'Location permission was denied. Allow location access in your browser settings and try again.'
  }
  if (error?.code === 2) {
    return 'Your current location is unavailable. Check device location services and try again.'
  }
  if (error?.code === 3) {
    return 'The location request timed out. Move to an area with a clearer GPS signal and retry.'
  }
  return 'Could not access your current location.'
}

function createLocation(position) {
  return {
    latitude: position.coords.latitude,
    longitude: position.coords.longitude,
    accuracy: position.coords.accuracy,
    timestamp: position.timestamp || Date.now()
  }
}

export default function useBrowserLocation() {
  const [location, setLocation] = useState(null)
  const [error, setError] = useState('')
  const [tracking, setTracking] = useState(false)
  const watchId = useRef(null)

  const getCurrentLocation = useCallback(() => new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      const unsupported = new Error(
        'This browser does not support location access.')
      setError(unsupported.message)
      reject(unsupported)
      return
    }

    setError('')
    try {
      navigator.geolocation.getCurrentPosition(position => {
        const current = createLocation(position)
        setLocation(current)
        resolve(current)
      }, reason => {
        const failure = new Error(locationError(reason))
        setError(failure.message)
        reject(failure)
      }, GPS_OPTIONS)
    } catch (reason) {
      const failure = new Error(reason instanceof Error
        ? reason.message : 'Could not access your current location.')
      setError(failure.message)
      reject(failure)
    }
  }), [])

  const stopTracking = useCallback(() => {
    if (watchId.current !== null && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchId.current)
    }
    watchId.current = null
    setTracking(false)
  }, [])

  const startTracking = useCallback(() => {
    if (!navigator.geolocation) {
      setError('This browser does not support location access.')
      return false
    }
    if (watchId.current !== null) return true

    setError('')
    try {
      watchId.current = navigator.geolocation.watchPosition(position => {
        setLocation(createLocation(position))
      }, reason => {
        const message = locationError(reason)
        setError(message)
        if (reason.code === 1 && watchId.current !== null) {
          navigator.geolocation.clearWatch(watchId.current)
          watchId.current = null
          setTracking(false)
        }
      }, GPS_OPTIONS)
      setTracking(true)
      return true
    } catch (reason) {
      setError(reason instanceof Error
        ? reason.message : 'Could not start location tracking.')
      return false
    }
  }, [])

  useEffect(() => () => {
    if (watchId.current !== null && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchId.current)
    }
  }, [])

  return {
    location,
    error,
    tracking,
    getCurrentLocation,
    startTracking,
    stopTracking,
    clearError: () => setError('')
  }
}
