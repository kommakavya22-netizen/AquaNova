import { useState } from 'react'
import { LoaderCircle, MapPin, Search } from 'lucide-react'
import api from '../api/client.js'

export default function AddressSearch({ onSelect, disabled = false }) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [searched, setSearched] = useState(false)

  const search = async event => {
    event.preventDefault()
    const address = query.trim()
    if (address.length < 3) {
      setError('Enter at least 3 characters to search.')
      setResults([])
      setSearched(false)
      return
    }

    setLoading(true)
    setError('')
    setResults([])
    setSearched(false)
    try {
      const response = await api.get('/geocoding/search', {
        params: { q: address }
      })
      if (!Array.isArray(response.data)) {
        throw new Error('Address search returned an unexpected response.')
      }
      setResults(response.data)
      setSearched(true)
    } catch (requestError) {
      const message = requestError.response?.data?.message
      setError(typeof message === 'string'
        ? message : 'Address search is temporarily unavailable.')
    } finally {
      setLoading(false)
    }
  }

  const select = result => {
    if (typeof result.displayName !== 'string'
        || !Number.isFinite(Number(result.latitude))
        || !Number.isFinite(Number(result.longitude))) {
      setError('This address result is incomplete. Search again or select the map manually.')
      return
    }
    if (result.displayName.length > 255) {
      setError('This address result is too long to save. Enter a shorter address and select the map location.')
      return
    }
    onSelect(result)
    setQuery(result.displayName)
    setResults([])
    setSearched(false)
    setError('')
  }

  return <section className="address-search" aria-label="Search an Indian address">
    <form className="address-search-form" onSubmit={search}>
      <label htmlFor="incident-address-search">Search an address in India</label>
      <span className="address-search-input">
        <Search size={15} aria-hidden="true" />
        <input
          id="incident-address-search"
          value={query}
          onChange={event => {
            setQuery(event.target.value)
            setError('')
            setResults([])
            setSearched(false)
          }}
          placeholder="e.g. Kanuru, Vijayawada"
          maxLength={200}
          autoComplete="off"
          disabled={disabled || loading}
        />
        <button type="submit" disabled={disabled || loading}>
          {loading
            ? <LoaderCircle size={14} className="address-search-spinner" />
            : <Search size={14} />}
          {loading ? 'Searching' : 'Search'}
        </button>
      </span>
    </form>

    {error && <p className="address-search-error" role="alert">{error}</p>}
    {searched && results.length === 0
      && <p className="address-search-note" role="status">
        No matching Indian addresses found. Try adding a locality or city.
      </p>}
    {results.length > 0 && <div className="address-search-results"
      aria-label="Address search results">
      {results.map(result => <button
        type="button"
        key={`${result.latitude},${result.longitude},${result.displayName}`}
        onClick={() => select(result)}
        disabled={disabled}>
        <MapPin size={15} aria-hidden="true" />
        <span>
          <strong>{result.displayName}</strong>
          <small>{result.type || 'Address'} · {Number(result.latitude).toFixed(5)}, {Number(result.longitude).toFixed(5)}</small>
        </span>
      </button>)}
    </div>}
    <p className="address-search-attribution">
      Search is sent to OpenStreetMap Nominatim. Map data ©{' '}
      <a href="https://www.openstreetmap.org/copyright"
        target="_blank" rel="noreferrer">OpenStreetMap contributors</a>.
    </p>
  </section>
}
