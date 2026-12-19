import { Component, lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { BrowserRouter, NavLink, Navigate, Route, Routes, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { Toaster, toast } from 'react-hot-toast'
import { INDIA_CENTER, INDIA_ZOOM, VIJAYAWADA_CENTER, VIJAYAWADA_ZOOM } from './utils/mapConstants.js'
import useBrowserLocation from './hooks/useBrowserLocation.js'
import AddressSearch from './components/AddressSearch.jsx'
import api from './api/client.js'
import {
  Activity, AlertTriangle, ArrowRight, Bell, CalendarDays, Check,
  CheckCircle2, ChevronDown, ChevronLeft, ChevronRight, ClipboardCheck,
  Droplets, Eye, EyeOff, Filter, Gauge, LocateFixed, LogOut, Map as MapIcon,
  MapPin, Menu, MessageSquareText, Plus, Search, ShieldCheck,
  Star, Upload, UserRound, Users, Waves, Wrench, X
} from 'lucide-react'
import './App.css'

const MapCanvas = lazy(() => import('./components/MapCanvas.jsx'))
const AnalyticsCharts = lazy(() => import('./components/AnalyticsCharts.jsx'))

const PRIORITY = { HIGH: '#dc2626', MEDIUM: '#f59e0b', LOW: '#16a34a' }
const PRIORITY_NAME = { HIGH: 'High', MEDIUM: 'Medium', LOW: 'Low' }
const STATUS_OPTIONS = ['OPEN', 'ASSIGNED', 'IN_PROGRESS', 'PENDING_VERIFICATION', 'VERIFICATION_FAILED', 'CLOSED', 'DUPLICATE']
const ARRAY_ENDPOINTS = new Set([
  '/dashboard/technicians',
  '/dashboard/pending-verifications',
  '/issues',
  '/issues/map',
  '/issues/my-reports',
  '/priority/ranked',
  '/duplicates/incidents',
  '/feedback/my-feedback',
  '/feedback/all',
  '/notifications'
])
const DASHBOARD_COLLECTIONS = {
  '/dashboard/coordinator': 'incidents',
  '/dashboard/citizen': 'reports',
  '/dashboard/technician': 'workOrders'
}
const STAT_CARD_ICONS = {
  blue: Activity,
  cyan: Waves,
  red: AlertTriangle,
  orange: MapPin,
  green: CheckCircle2
}

function authData() {
  try { return JSON.parse(localStorage.getItem('aquanova_auth') || 'null') } catch { return null }
}

function validateLiveData(path, data) {
  const endpoint = path.split('?')[0]
  if (ARRAY_ENDPOINTS.has(endpoint) && !Array.isArray(data)) {
    throw new Error(`The server returned an invalid list for ${endpoint}.`)
  }
  const collection = DASHBOARD_COLLECTIONS[endpoint]
  if (collection && (!data || typeof data !== 'object' || Array.isArray(data)
      || !Array.isArray(data[collection]))) {
    throw new Error(`The server returned an invalid ${collection} dashboard response.`)
  }
  return data
}

function useLiveApi(path, interval = 0) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [lastUpdated, setLastUpdated] = useState(null)
  const inFlight = useRef(false)
  const refresh = useCallback(async (quiet = false) => {
    if (inFlight.current) return
    if (!quiet) setLoading(true)
    inFlight.current = true
    try {
      const response = await api.get(path)
      const currentData = validateLiveData(path, response.data)
      setData(currentData)
      setError(null)
      setLastUpdated(Date.now())
    } catch (error) {
      setError(error)
      if (!quiet) toast.error(getError(error, 'Unable to load current data'))
      throw error
    } finally {
      inFlight.current = false
      setLoading(false)
    }
  }, [path])
  useEffect(() => {
    let active = true
    let hasLoaded = false
    let timer
    const controller = new AbortController()
    const load = async () => {
      if (inFlight.current) {
        if (active) timer = window.setTimeout(load, 250)
        return
      }
      inFlight.current = true
      try {
        const response = await api.get(path, { signal: controller.signal })
        const currentData = validateLiveData(path, response.data)
        if (active) {
          setData(currentData)
          setError(null)
          setLastUpdated(Date.now())
          hasLoaded = true
        }
      } catch (error) {
        if (active) {
          setError(error)
          if (!hasLoaded) toast.error(getError(error, 'Unable to load current data'))
        }
      } finally {
        inFlight.current = false
        if (active) setLoading(false)
      }
      if (active && interval) timer = window.setTimeout(load, interval)
    }
    load()
    return () => {
      active = false
      controller.abort()
      window.clearTimeout(timer)
    }
  }, [path, interval])
  return { data, setData, loading, error, lastUpdated, refresh }
}

function Logo({ small = false }) {
  return <span className="brand"><span className="brand-icon"><Droplets size={small ? 17 : 19} /></span><span>AquaNova</span></span>
}

function Button({ children, variant = 'primary', className = '', ...props }) {
  return <button className={`button button-${variant} ${className}`} {...props}>{children}</button>
}

function MapPicker(props) {
  return <Suspense fallback={<div className="map-loading">Loading interactive map…</div>}><MapCanvas {...props} /></Suspense>
}

function PageMotion({ children }) {
  const location = useLocation()
  return <div key={location.pathname} className="page-motion">{children}</div>
}

function Loading({ label = 'Loading data' }) {
  return <div className="loading-view"><span className="spinner" /><p>{label}</p></div>
}

function LoadError({ message = 'Could not load live data. Please try again.', onRetry }) {
  const retry = onRetry || (() => window.location.reload())
  return <div className="load-error" role="alert"><AlertTriangle size={18} /><p>{message}</p><button className="button button-outline" type="button" onClick={retry}>Retry</button></div>
}

class PageErrorBoundary extends Component {
  state = { error: null }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    console.error('AquaNova page render failed:', error, info.componentStack)
  }

  render() {
    if (this.state.error) {
      return <section className="page-crash surface-card" role="alert">
        <AlertTriangle size={22} />
        <h2>This page could not be displayed</h2>
        <p>{this.state.error.message || 'An unexpected rendering error occurred.'}</p>
        <button className="button button-outline" type="button" onClick={() => window.location.reload()}>Reload page</button>
      </section>
    }
    return this.props.children
  }
}

function EmptyState({ icon: Icon = Droplets, title, detail, action }) {
  return <div className="empty-state"><span><Icon size={22} /></span><strong>{title}</strong><p>{detail}</p>{action}</div>
}

function PageHeader({ title, subtitle, action, eyebrow }) {
  return <header className="page-header"><div>{eyebrow && <span className="page-eyebrow">{eyebrow}</span>}<h1>{title}</h1>{subtitle && <p>{subtitle}</p>}</div>{action}</header>
}

function SectionTitle({ title, note, action }) {
  return <div className="section-title"><div><h2>{title}</h2>{note && <p>{note}</p>}</div>{action}</div>
}

function StatCard({ label, value, tone = 'blue', note, icon: Icon }) {
  const MetricIcon = Icon || STAT_CARD_ICONS[tone] || Activity
  return <article className={`metric-card tone-${tone}`}><span className="metric-icon"><MetricIcon size={20} /></span><div><span>{label}</span><strong>{value ?? '—'}</strong>{note && <small>{note}</small>}</div></article>
}

function PriorityPill({ value }) {
  const level = String(value || 'LOW').toUpperCase()
  return <span className={`priority-pill priority-${level.toLowerCase()}`}><i />{PRIORITY_NAME[level] || level} Priority</span>
}

function StatusPill({ value }) {
  const status = String(value || 'OPEN').toUpperCase()
  const labels = { OPEN: 'Submitted', ASSIGNED: 'Assigned', IN_PROGRESS: 'In Progress', PENDING_VERIFICATION: 'Under Review', CLOSED: 'Resolved', DUPLICATE: 'Duplicate', VERIFIED: 'Verified', VERIFICATION_FAILED: 'Needs Follow-up' }
  return <span className={`status-pill status-${status.toLowerCase()}`}>{labels[status] || status.replaceAll('_', ' ')}</span>
}

function ReportId({ issue }) {
  const id = issue?.id
  const date = issue?.reportedAt ? new Date(issue.reportedAt) : null
  const year = date && !Number.isNaN(date.valueOf()) ? date.getFullYear() : null
  return <span className="report-id">{year ? `AN-${year}-${String(id ?? '—').padStart(4, '0')}` : `AN-${String(id ?? '—').padStart(6, '0')}`}</span>
}

function ReportDate({ date }) {
  if (!date) return '—'
  const parsed = new Date(date)
  return Number.isNaN(parsed.valueOf()) ? '—' : parsed.toLocaleDateString(undefined, { day: '2-digit', month: 'short', year: 'numeric' })
}

function ImagePreview({ mediaId, alt }) {
  const [image, setImage] = useState({ mediaId: null, src: '', failed: false })
  useEffect(() => {
    let objectUrl
    let active = true
    api.get(`/media/view/${mediaId}`, { responseType: 'blob' }).then(response => {
      objectUrl = URL.createObjectURL(response.data)
      if (active) setImage({ mediaId, src: objectUrl, failed: false })
    }).catch(() => { if (active) setImage({ mediaId, src: '', failed: true }) })
    return () => { active = false; if (objectUrl) URL.revokeObjectURL(objectUrl) }
  }, [mediaId])
  if (image.mediaId !== mediaId) return <div className="image-unavailable">Loading photo…</div>
  if (image.failed) return <div className="image-unavailable">Image unavailable</div>
  if (!image.src) return <div className="image-unavailable">Loading photo…</div>
  return <img className="evidence-image" src={image.src} alt={alt} />
}

function LocalPhotoPreview({ file, onRemove }) {
  const src = useMemo(() => URL.createObjectURL(file), [file])
  useEffect(() => () => URL.revokeObjectURL(src), [src])
  return <figure className="local-photo-preview"><img src={src} alt="Selected report photograph preview" /><figcaption><span>{file.name}</span>{onRemove && <button type="button" className="row-link" onClick={onRemove}>Remove photo</button>}</figcaption></figure>
}

async function fetchWorkOrderMedia(issueId) {
  if (!issueId) return []
  return fetchIssueMedia(issueId)
}

async function fetchIssueMedia(issueId) {
  const response = await api.get(`/media/issue/${issueId}`)
  if (!Array.isArray(response.data)) throw new Error('The server returned an invalid photograph list.')
  return response.data
}

function repairEvidenceImages(images) {
  return images.filter(image => ['BEFORE_REPAIR', 'AFTER_REPAIR'].includes(image.evidenceType))
}

function Modal({ title, subtitle, onClose, children, wide = false }) {
  useEffect(() => {
    const onKey = event => { if (event.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  return <div className="modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) onClose() }}><section className={`modal-card modal-enter ${wide ? 'modal-wide' : ''}`} role="dialog" aria-modal="true"><header className="modal-header"><div><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div><button className="icon-button" onClick={onClose} aria-label="Close"><X size={18} /></button></header><div className="modal-content">{children}</div></section></div>
}

function AccessPortal() {
  return <main className="portal-page">
    <header className="public-header"><NavLink to="/" className="logo-link"><Logo /></NavLink><NavLink to="/" className="public-back">Back to home</NavLink></header>
    <section className="portal-content"><span className="page-eyebrow">AQUANOVA ACCESS</span><h1>Choose your portal</h1><p>Sign in to continue to the tools for your role.</p>
      <div className="portal-grid">
        {[
          { role: 'REPORTER', name: 'Citizen portal', detail: 'Report leaks and follow repair progress.', icon: MapPin },
          { role: 'COORDINATOR', name: 'Coordinator console', detail: 'Review reports and dispatch field crews.', icon: Activity },
          { role: 'TECHNICIAN', name: 'Technician workspace', detail: 'Document and complete assigned repairs.', icon: Wrench }
        ].map(item => <NavLink key={item.role} to={`/login?role=${item.role}`} className="portal-card"><span className="portal-icon"><item.icon size={21} /></span><strong>{item.name}</strong><p>{item.detail}</p><span className="portal-enter">Continue <ArrowRight size={14} /></span></NavLink>)}
      </div>
      <p className="portal-register">Need an account? <NavLink to="/register">Create one</NavLink></p>
    </section>
  </main>
}

function AuthPage({ register = false }) {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const roleFromQuery = params.get('role')
  const [form, setForm] = useState({ name: '', email: '', password: '', role: roleFromQuery || 'REPORTER', invitationCode: '' })
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmation, setShowConfirmation] = useState(false)
  const [busy, setBusy] = useState(false)
  const submit = async event => {
    event.preventDefault()
    if (register && form.password !== confirmPassword) return toast.error('Passwords do not match')
    setBusy(true)
    try {
      if (register) {
        const { name, email, password, role, invitationCode } = form
        await api.post('/auth/register', { name, email, password, role, invitationCode })
        toast.success('Account created. Sign in to continue.')
        navigate(`/login?role=${form.role}`)
      } else {
        const { data } = await api.post('/auth/login', { email: form.email, password: form.password })
        if (roleFromQuery && data.role !== roleFromQuery) {
          toast.error(`This account is registered as ${data.role.toLowerCase()}, not ${roleFromQuery.toLowerCase()}.`)
          return
        }
        localStorage.setItem('aquanova_token', data.token)
        localStorage.setItem('aquanova_auth', JSON.stringify({ userId: data.userId, name: data.name, email: data.email, role: data.role, dashboard: data.dashboard }))
        navigate(data.role === 'COORDINATOR' ? '/coordinator' : data.role === 'TECHNICIAN' ? '/technician' : '/citizen')
      }
    } catch (error) {
      toast.error(error.response?.data?.message || (register ? 'Registration failed' : 'Sign in failed'))
    } finally { setBusy(false) }
  }
  const hero = '/water-network.jpg'
  return <main className="auth-page">
    <aside className="auth-photo" style={{ backgroundImage: `linear-gradient(180deg,rgba(5,36,58,.04),rgba(5,36,58,.55)),url(${hero})` }}><NavLink to="/" className="logo-link"><Logo /></NavLink><span>Every drop matters.<br />Every report counts.</span><small className="photo-credit">Photo: Vraj Acharya / WELL Labs · CC BY-SA 4.0</small></aside>
    <section className="auth-side"><div className="auth-main"><span className="page-eyebrow">{register ? 'JOIN AQUANOVA' : 'SECURE ROLE ACCESS'}</span><h1>{register ? 'Create your account' : 'Login to AquaNova'}</h1><p>{register ? 'Play a part in protecting your community’s water.' : 'Sign in to your water operations workspace.'}</p>{params.get('expired') && <p className="auth-notice" role="status">Your session expired. Sign in again to continue.</p>}
      <form className="form-stack" onSubmit={submit}>
        {register && <label>Full name<input required autoComplete="name" value={form.name} onChange={event => setForm({ ...form, name: event.target.value })} placeholder="Your name" /></label>}
        {register && <label>Account role<select value={form.role} onChange={event => setForm({ ...form, role: event.target.value })}><option value="REPORTER">Citizen Reporter</option><option value="COORDINATOR">Service Coordinator</option><option value="TECHNICIAN">Field Technician</option></select></label>}
        {register && form.role !== 'REPORTER' && <label>Staff invitation code<input required value={form.invitationCode} onChange={event => setForm({ ...form, invitationCode: event.target.value })} placeholder="Enter your invitation code" /></label>}
        <label>Email address<input required type="email" autoComplete="email" value={form.email} onChange={event => setForm({ ...form, email: event.target.value })} placeholder="name@example.com" /></label>
        <label>Password<span className="password-field"><input required type={showPassword ? 'text' : 'password'} minLength={register ? 8 : undefined} autoComplete={register ? 'new-password' : 'current-password'} value={form.password} onChange={event => setForm({ ...form, password: event.target.value })} placeholder={register ? 'At least 8 characters' : 'Your password'} /><button type="button" aria-label={showPassword ? 'Hide password' : 'Show password'} onClick={() => setShowPassword(value => !value)}>{showPassword ? <EyeOff size={16} /> : <Eye size={16} />}</button></span></label>
        {register && <label>Confirm password<span className="password-field"><input required type={showConfirmation ? 'text' : 'password'} autoComplete="new-password" value={confirmPassword} onChange={event => setConfirmPassword(event.target.value)} placeholder="Re-enter your password" /><button type="button" aria-label={showConfirmation ? 'Hide confirmation password' : 'Show confirmation password'} onClick={() => setShowConfirmation(value => !value)}>{showConfirmation ? <EyeOff size={16} /> : <Eye size={16} />}</button></span></label>}
        <Button type="submit" disabled={busy}>{busy ? 'Please wait…' : register ? 'Create account' : 'Login'} <ArrowRight size={16} /></Button>
      </form>
      <p className="auth-switch">{register ? 'Already have an account?' : 'New to AquaNova?'} <NavLink to={register ? '/portal' : '/register'}>{register ? 'Sign in' : 'Create an account'}</NavLink></p>
    </div><p className="auth-legal">AquaNova · Secure municipal water response</p></section>
  </main>
}

function Protected({ role, children }) {
  const user = authData()
  if (!user || !localStorage.getItem('aquanova_token')) return <Navigate to="/portal" replace />
  if (role && user.role !== role) return <Navigate to="/" replace />
  return children
}

function Sidebar({ role, collapsed, setCollapsed, user, onNavigate }) {
  const currentLocation = useLocation()
  const links = role === 'COORDINATOR'
    ? [
      ['Operations Overview', '/coordinator', Activity, true],
      ['Live Water Map', '/coordinator/map', MapIcon],
      ['Report Management', '/coordinator/reports', ClipboardCheck],
      ['Duplicate Detection', '/coordinator/duplicates', Users],
      ['Field Technicians', '/coordinator/technicians', UserRound],
      ['Verification Queue', '/coordinator/verification', ShieldCheck],
      ['Service Analytics', '/coordinator/analytics', Gauge],
      ['Citizen Feedback', '/coordinator/feedback', MessageSquareText],
      ['Notifications', '/coordinator/notifications', Bell],
      ['My Profile', '/coordinator/profile', UserRound]
    ]
    : role === 'TECHNICIAN'
    ? [
      ['Dashboard', '/technician', Activity, true],
      ['My Work Orders', '/technician/orders', Wrench],
      ['Repair Evidence', '/technician/orders#repair-evidence', Upload],
      ['GPS Verification', '/technician/orders#gps-verification', LocateFixed],
      ['Repair Checklist', '/technician/orders#repair-checklist', ClipboardCheck],
      ['Work History', '/technician/history', CheckCircle2],
      ['Notifications', '/technician/notifications', Bell],
      ['My Profile', '/technician/profile', UserRound]
    ]
      : [['Citizen Dashboard', '/citizen', Activity, true], ['Report an Issue', '/citizen/report', Plus], ['My Reports', '/citizen/reports', ClipboardCheck], ['Water Map', '/citizen/map', MapIcon], ['My Feedback', '/citizen/feedback', MessageSquareText], ['Notifications', '/citizen/notifications', Bell], ['My Profile', '/citizen/profile', UserRound]]
  const title = role === 'COORDINATOR' ? 'Service Coordinator' : role === 'TECHNICIAN' ? 'Field Technician' : 'Citizen Reporter'
  return <aside className={`sidebar ${collapsed ? 'is-collapsed' : ''}`}>
    <div className="sidebar-head"><NavLink to="/" className="logo-link"><Logo small={collapsed} /></NavLink><button className="collapse-toggle" onClick={() => setCollapsed(!collapsed)} aria-label={collapsed ? 'Expand navigation' : 'Collapse navigation'}>{collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}</button></div>
    {!collapsed && <div className="sidebar-user"><span>{user?.name?.slice(0, 1) || 'A'}</span><div><small>{title}</small><strong>{user?.name || 'AquaNova user'}</strong><em>{role === 'COORDINATOR' ? 'Operations' : role === 'TECHNICIAN' ? 'Field Operations' : 'Community'}</em></div></div>}
    <nav className="side-nav">{links.map(([label, to, Icon, end]) => {
      const targetHash = to.includes('#') ? `#${to.split('#')[1]}` : ''
      const baseWorkOrders = role === 'TECHNICIAN' && to === '/technician/orders'
      return <NavLink key={to} to={to} end={!!end} title={collapsed ? label : undefined}
        className={({ isActive }) => isActive && (targetHash
          ? currentLocation.hash === targetHash
          : !baseWorkOrders || !currentLocation.hash) ? 'active' : ''}
        onClick={onNavigate}><Icon size={17} /><span>{label}</span></NavLink>
    })}</nav>
    <div className="side-footer"><button onClick={() => { localStorage.removeItem('aquanova_token'); localStorage.removeItem('aquanova_auth'); window.location.assign('/') }}><LogOut size={16} /><span>Sign Out</span></button></div>
  </aside>
}

function NotificationBell() {
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [notifications, setNotifications] = useState([])
  const [unread, setUnread] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const refresh = useCallback(async () => {
    try {
      const [list, count] = await Promise.all([
        api.get('/notifications'),
        api.get('/notifications/unread-count')
      ])
      setNotifications(Array.isArray(list.data) ? list.data : [])
      setUnread(Number(count.data?.count || 0))
      setError('')
    } catch (requestError) {
      setError(getError(requestError, 'Could not load notifications.'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    refresh()
    const timer = window.setInterval(refresh, 10000)
    return () => window.clearInterval(timer)
  }, [refresh])

  const openNotification = async (item) => {
    try {
      if (!item.readAt) {
        await api.put(`/notifications/${item.id}/read`)
        setUnread(value => Math.max(0, value - 1))
        setNotifications(current => current.map(entry =>
          entry.id === item.id
            ? { ...entry, readAt: new Date().toISOString() }
            : entry))
      }
    } catch (requestError) {
      toast.error(getError(requestError, 'Could not mark notification as read.'))
    }
    setOpen(false)
    if (item.navigationTarget) navigate(item.navigationTarget)
  }

  const markAll = async () => {
    try {
      await api.put('/notifications/read-all')
      setUnread(0)
      setNotifications(current => current.map(item =>
        item.readAt ? item : { ...item, readAt: new Date().toISOString() }))
    } catch (requestError) {
      toast.error(getError(requestError, 'Could not mark notifications as read.'))
    }
  }

  return <div className="notification-center">
    <button className="top-icon notification-trigger" onClick={() => setOpen(value => !value)}
      aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`}>
      <Bell size={17} />{unread > 0 && <span className="notification-badge">{unread > 99 ? '99+' : unread}</span>}
    </button>
    {open && <section className="notification-dropdown" aria-label="Notifications">
      <div className="notification-head"><strong>Notifications</strong><button type="button" onClick={markAll} disabled={!unread}>Mark all read</button></div>
      {loading ? <Loading label="Loading notifications…" /> : error ? <p className="notification-empty">{error}</p> :
        notifications.length ? <div className="notification-list">{notifications.slice(0, 8).map(item =>
          <button type="button" key={item.id} className={`notification-row ${item.readAt ? 'is-read' : 'is-unread'}`} onClick={() => openNotification(item)}>
            <span className="notification-dot" /><div><strong>{item.title || item.notificationType?.replaceAll('_', ' ')}</strong><p>{item.message}</p><small>{item.createdAt ? new Date(item.createdAt).toLocaleString() : 'Time unavailable'}</small></div>
          </button>)}</div> : <p className="notification-empty">No notifications yet.</p>}
    </section>}
  </div>
}

function NotificationHistory() {
  const { data, loading, error, refresh } = useLiveApi('/notifications', 10000)
  const [busyId, setBusyId] = useState(null)
  const markRead = async (item) => {
    if (item.readAt) return
    setBusyId(item.id)
    try {
      await api.put(`/notifications/${item.id}/read`)
      await refresh(true)
    } catch (requestError) {
      toast.error(getError(requestError, 'Could not update notification.'))
    } finally {
      setBusyId(null)
    }
  }
  if (loading && !data) return <Loading label="Loading notifications…" />
  if (error && !data) return <LoadError message={getError(error, 'Could not load notifications.')} />
  return <div className="dashboard-page">
    <PageHeader title="Notifications" subtitle="Your persistent AquaNova activity history" />
    <section className="surface-card notification-history">
      {data?.length ? data.map(item => <article key={item.id} className={item.readAt ? 'notification-history-row is-read' : 'notification-history-row is-unread'}>
        <span className="notification-dot" /><div><strong>{item.title || item.notificationType?.replaceAll('_', ' ')}</strong><p>{item.message}</p><small>{item.createdAt ? new Date(item.createdAt).toLocaleString() : 'Time unavailable'}</small></div>
        <button className="button button-outline" disabled={busyId === item.id || Boolean(item.readAt)} onClick={() => markRead(item)}>{item.readAt ? 'Read' : busyId === item.id ? 'Updating…' : 'Mark read'}</button>
      </article>) : <EmptyState icon={Bell} title="No notifications" detail="AquaNova notifications will appear here." />}
    </section>
  </div>
}

function AppShell({ role }) {
  const user = authData()
  const location = useLocation()
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const titles = {
    '/coordinator': ['Coordinator Control Center', 'Service Coordinator Operations Console'],
    '/technician': ['Field Operations · Service Area', 'Field Technician Workspace'],
    '/citizen': ['Community Water Reports', 'Citizen Reporting Portal']
  }
  const [crumb, title] = role === 'COORDINATOR' ? titles['/coordinator'] : role === 'TECHNICIAN' ? titles['/technician'] : titles['/citizen']
  const signOut = () => { localStorage.removeItem('aquanova_token'); localStorage.removeItem('aquanova_auth'); window.location.assign('/') }
  return <div className={`app-shell ${collapsed ? 'shell-collapsed' : ''} ${mobileOpen ? 'mobile-open' : ''}`}>
    <Sidebar role={role} collapsed={collapsed} setCollapsed={setCollapsed} user={user} onNavigate={() => setMobileOpen(false)} />
    <div className="workspace">
      <header className="topbar"><button className="mobile-nav-button" onClick={() => setMobileOpen(!mobileOpen)} aria-label="Open navigation"><Menu size={19} /></button><div className="topbar-title"><span>AquaNova / {crumb}</span><strong>{title}</strong></div><div className="topbar-tools"><NotificationBell /><button className="top-icon top-signout" onClick={signOut} aria-label="Sign out"><LogOut size={17} /></button><span className="top-avatar">{user?.name?.slice(0, 1) || 'A'}</span></div></header>
      <main className="workspace-content"><PageErrorBoundary key={location.pathname}><Suspense fallback={<Loading label="Loading page…" />}><PageMotion><Routes>
        {role === 'COORDINATOR' && <Route path="*" element={<CoordinatorRoutes />} />}
        {role === 'TECHNICIAN' && <Route path="*" element={<TechnicianRoutes />} />}
        {role === 'REPORTER' && <Route path="*" element={<CitizenRoutes />} />}
      </Routes></PageMotion></Suspense></PageErrorBoundary></main>
    </div>
    {mobileOpen && <button className="mobile-overlay" onClick={() => setMobileOpen(false)} aria-label="Close navigation" />}
  </div>
}

function PublicLanding() {
  return <main className="landing-page">
    <nav className="landing-nav"><NavLink to="/" className="logo-link"><Logo /></NavLink><div className="landing-links"><NavLink to="/">Home</NavLink><a href="#how">How it works</a><a href="#features">Features</a><a href="#about">About</a></div><div className="landing-account"><NavLink to="/portal" className="landing-login">Login</NavLink><NavLink to="/portal" className="button button-primary">Get Started <ArrowRight size={15} /></NavLink></div></nav>
    <section className="landing-hero">
      <div className="landing-copy"><span className="landing-tag"><Waves size={14} /> SMART CITY WATER MANAGEMENT</span><h1>Every Drop Matters.<br />Every Report Counts.</h1><p className="landing-description">Report water loss, track repairs and help municipal teams build a water-efficient future.</p><div className="landing-ctas"><NavLink to="/register" className="button button-primary">Report an Issue <ArrowRight size={16} /></NavLink><NavLink to="/portal" className="button button-outline">Get Started</NavLink></div><p className="landing-support">Report Water Loss. Track Every Repair.</p></div>
      <figure className="landing-photo"><img src="/water-network.jpg" alt="Doddabommasandra Lake sewage treatment plant in Bengaluru, India" /><figcaption><span>Urban water treatment · Bengaluru, India</span><small className="photo-credit">Photo: Vraj Acharya / WELL Labs · CC BY-SA 4.0</small></figcaption></figure>
    </section>
    <section className="landing-features" aria-label="AquaNova features">{[[MapPin,'Report Issues Easily'],[Activity,'Track Repair Progress'],[ShieldCheck,'Verified Resolutions'],[Droplets,'Safer, Cleaner Communities']].map(([Icon,label]) => <div key={label}><Icon size={19} /><strong>{label}</strong></div>)}</section>
    <section className="landing-workflow" id="how"><div><span className="page-eyebrow">HOW AQUANOVA WORKS</span><h2>From the first report to verified repair.</h2><p>One clear workflow connects residents with municipal response teams.</p></div><div className="workflow-steps">{[
      ['01','Report','A citizen adds issue details, location and a photo.'],
      ['02','Prioritize','The backend evaluates priority and possible duplicates.'],
      ['03','Review','A coordinator reviews the incident and available details.'],
      ['04','Assign','A coordinator assigns an eligible field technician.'],
      ['05','Repair','The technician submits photos, checklist and GPS.'],
      ['06','Verify','A coordinator verifies the evidence before closure.']
    ].map(([number,title,detail]) => <article key={number}><span>{number}</span><strong>{title}</strong><small>{detail}</small></article>)}</div></section>
    <section className="landing-capabilities" id="features"><span className="page-eyebrow">BUILT FOR PUBLIC SERVICE</span><h2>One platform for every step of response.</h2><div>{[[ClipboardCheck,'Issue reporting','Location-aware reports with citizen-submitted evidence.'],[Gauge,'Priority review','Backend priority scores help coordinators triage open incidents.'],[Wrench,'Field repair','Technicians document work with photos and completion checks.'],[CheckCircle2,'Repair verification','Coordinators review evidence before incidents are closed.']].map(([Icon,title,detail]) => <article key={title}><Icon size={19} /><strong>{title}</strong><p>{detail}</p></article>)}</div></section>
    <footer className="landing-footer" id="about"><Logo small /><span>Transparent water loss reporting and municipal response.</span><NavLink to="/portal">Access your portal <ArrowRight size={14} /></NavLink></footer>
  </main>
}

function getError(error, fallback) {
  return error?.response?.data?.message || (error instanceof Error && !error.response ? error.message : '') || fallback
}

function CoordinatorOverview() {
  const { data, loading, error } = useLiveApi('/dashboard/coordinator', 10000)
  const { data: techs } = useLiveApi('/dashboard/technicians', 30000)
  const navigate = useNavigate()
  if (loading && !data) return <Loading label="Loading operations console…" />
  if (error && !data) return <LoadError message={getError(error, 'Could not load operations data.')} />
  const counts = data || {}
  const reports = counts.incidents || []
  const categories = Object.entries(reports.reduce((total, issue) => {
    const category = issue.category || 'Uncategorized'
    total[category] = (total[category] || 0) + 1
    return total
  }, {})).map(([category, total]) => ({ category, reports: total }))
  const priorities = [
    { name: 'High', value: counts.highPriority || 0, color: PRIORITY.HIGH },
    { name: 'Medium', value: counts.mediumPriority || 0, color: PRIORITY.MEDIUM },
    { name: 'Low', value: counts.lowPriority || 0, color: PRIORITY.LOW }
  ].filter(item => item.value > 0)
  const statuses = [
    { name: 'Open', reports: counts.openIncidents || 0 },
    { name: 'Assigned', reports: counts.assignedIncidents || 0 },
    { name: 'In progress', reports: counts.inProgressIncidents || 0 },
    { name: 'Verification', reports: counts.pendingVerification || 0 },
    { name: 'Resolved', reports: counts.closedIncidents || 0 }
  ]
  return <div className="dashboard-page">
    <PageHeader title="Operations Overview" subtitle="Municipal incident command center" action={<NavLink className="button button-cyan" to="/coordinator/map"><MapIcon size={15} /> Live Water Map</NavLink>} />
    <div className="metric-grid metric-grid-seven">
      <StatCard label="Total Reported Issues" value={counts.totalReports} tone="blue" icon={ClipboardCheck} />
      <StatCard label="Active Canonical Issues" value={counts.activeIncidents} tone="cyan" icon={Activity} />
      <StatCard label="High Priority" value={counts.highPriority} tone="red" icon={AlertTriangle} />
      <StatCard label="Assigned" value={counts.assignedIncidents} tone="orange" icon={Wrench} />
      <StatCard label="In Progress" value={counts.inProgressIncidents} tone="cyan" icon={Activity} />
      <StatCard label="Pending Verification" value={counts.pendingVerification} tone="blue" icon={ShieldCheck} />
      <StatCard label="Resolved" value={counts.closedIncidents} tone="green" icon={CheckCircle2} />
    </div>
    <div className="overview-grid">
      <section className="surface-card alert-panel"><SectionTitle title={`Operations Alert Center${reports.length ? ` (${reports.length})` : ''}`} note="Active incidents ranked by priority" action={<NavLink to="/coordinator/reports">View queue <ArrowRight size={13} /></NavLink>} /><div className="alert-queue">
        {reports.slice(0, 5).map(issue => <div className="alert-item" key={issue.id}><span className={`alert-symbol ${issue.priorityLevel?.toLowerCase()}`}><AlertTriangle size={15} /></span><div><strong>{issue.status === 'OPEN' ? 'Unassigned' : issue.status?.replaceAll('_', ' ')} · {issue.priorityLevel || 'Priority'} report (<ReportId issue={issue} />)</strong><small>{issue.address || issue.category || 'Water loss report'}</small></div><Button variant="light" onClick={() => navigate('/coordinator/reports')}>Inspect</Button></div>)}
        {!reports.length && <EmptyState icon={CheckCircle2} title="No open incidents" detail="The coordinator queue is clear." />}
      </div></section>
      <section className="surface-card overview-map-card"><SectionTitle title="Live Water Loss Map" note="Current incidents from the municipal service area" action={<NavLink to="/coordinator/map">Open full map <ArrowRight size={13} /></NavLink>} /><MapPicker markers={reports} fallbackCenter={INDIA_CENTER} height={250} zoom={INDIA_ZOOM} /></section>
    </div>
    <section className="overview-analytics"><div className="dashboard-section-heading"><div><span className="page-eyebrow">LIVE SERVICE DATA</span><h2>Incident overview</h2></div><NavLink to="/coordinator/analytics">View analytics <ArrowRight size={14} /></NavLink></div><Suspense fallback={<Loading label="Loading incident charts…" />}><AnalyticsCharts categories={categories} priorities={priorities} statuses={statuses} /></Suspense></section>
    <section className="surface-card crew-strip"><div className="crew-copy"><UserRound size={17} /><div><strong>Technician Management</strong><span>{techs?.length ?? '—'} registered field technicians · dispatch directly from the report queue</span></div></div><NavLink className="button button-outline" to="/coordinator/technicians">Manage Field Crew ({techs?.length ?? '—'})</NavLink></section>
    <CoordinatorQueue compact />
  </div>
}

function CoordinatorMap() {
  const [status, setStatus] = useState('ACTIVE')
  const includeClosed = status === 'ALL' || status === 'CLOSED'
  const mapPath = `/issues/map${includeClosed ? '?includeClosed=true' : ''}`
  const { data: issues, loading, error, lastUpdated, refresh } =
    useLiveApi(mapPath, 10000)
  const { data: technicians, loading: technicianLoading,
    error: technicianError } = useLiveApi('/dashboard/technicians', 30000)
  const gps = useBrowserLocation()
  const [filter, setFilter] = useState('ALL')
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('ALL')
  const [full, setFull] = useState(false)
  const [mapResetKey, setMapResetKey] = useState(0)
  const [gpsRecenterKey, setGpsRecenterKey] = useState(0)
  const [selectedIssue, setSelectedIssue] = useState(null)
  const [assignment, setAssignment] = useState(null)
  const allIssues = issues || []
  const categories = [...new Set(allIssues.map(issue => issue.category).filter(Boolean))]
  const visible = allIssues.filter(issue => {
    const priority = filter === 'ALL' || issue.priorityLevel === filter
    const statusMatch = status === 'ACTIVE'
      ? issue.status !== 'CLOSED'
      : status === 'ALL' || issue.status === status
    const categoryMatch = category === 'ALL' || issue.category === category
    const searchMatch = `${issue.address || ''} ${issue.landmark || ''} ${issue.title || ''} ${issue.id}`.toLowerCase().includes(search.toLowerCase())
    return priority && statusMatch && categoryMatch && searchMatch
  })
  const fullScreen = () => setFull(value => !value)
  const locateMe = async () => {
    try {
      await gps.getCurrentLocation()
      setGpsRecenterKey(value => value + 1)
    } catch (locationError) {
      toast.error(locationError.message)
    }
  }
  const toggleFollowing = () => {
    if (gps.tracking) {
      gps.stopTracking()
      return
    }
    if (gps.startTracking() && gps.location) {
      setGpsRecenterKey(value => value + 1)
    }
  }
  const refreshMap = () => refresh(true).catch(refreshError => {
    toast.error(getError(refreshError, 'Could not refresh live incidents.'))
  })
  if (error && !issues) return <LoadError message={getError(error, 'Could not load live incidents.')} />
  return <div className={`dashboard-page ${full ? 'map-fullscreen' : ''}`}>
    <PageHeader title="Live Water Incident Map" subtitle="Active municipal incidents · refreshes every 10 seconds" action={<div className="map-head-actions">
      <button className="button button-outline" onClick={locateMe} disabled={loading}>Locate Me</button>
      <button className={`button ${gps.tracking ? 'button-cyan' : 'button-outline'}`} onClick={toggleFollowing}>{gps.tracking ? 'Stop Following' : 'Follow My Location'}</button>
      <button className="button button-outline" onClick={refreshMap}>Refresh</button>
      <button className="button button-outline" onClick={() => setMapResetKey(value => value + 1)}>Reset Map</button>
      <button className="button button-outline" onClick={fullScreen}>{full ? 'Exit Fullscreen' : 'Fullscreen'}</button>
    </div>} />
    <div className="metric-grid metric-grid-four map-metrics">
      <StatCard label="Total Active Incidents" value={allIssues.filter(issue => issue.status !== 'CLOSED').length} tone="blue" />
      <StatCard label="High Priority" value={allIssues.filter(issue => issue.status !== 'CLOSED' && issue.priorityLevel === 'HIGH').length} tone="red" />
      <StatCard label="Medium Priority" value={allIssues.filter(issue => issue.status !== 'CLOSED' && issue.priorityLevel === 'MEDIUM').length} tone="orange" />
      <StatCard label="Low Priority" value={allIssues.filter(issue => issue.status !== 'CLOSED' && issue.priorityLevel === 'LOW').length} tone="green" />
    </div>
    <section className="surface-card map-controls">
      <div className="map-tabs">{[['ALL','All Issues'],['HIGH','High Priority'],['MEDIUM','Medium Priority'],['LOW','Low Priority']].map(([value,label]) => <button key={value} className={filter === value ? 'selected' : ''} onClick={() => setFilter(value)}>{label}</button>)}</div>
      <div className="map-filter-row"><label className="search-field"><Search size={15} /><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search address, landmark or report ID" /></label>
        <label className="compact-select"><span className="sr-only">Category</span><select value={category} onChange={event => setCategory(event.target.value)}><option value="ALL">All Categories</option>{categories.map(value => <option key={value}>{value}</option>)}</select><ChevronDown size={14} /></label>
        <label className="compact-select"><span className="sr-only">Status</span><select value={status} onChange={event => setStatus(event.target.value)}><option value="ACTIVE">Active incidents</option><option value="ALL">All statuses including history</option>{STATUS_OPTIONS.map(value => <option key={value} value={value}>{value.replaceAll('_',' ')}</option>)}</select><ChevronDown size={14} /></label>
      </div>
    </section>
    {gps.error && <p className="inline-error gps-error" role="status">{gps.error}</p>}
    {gps.location && gps.location.accuracy > 100 && <p className="gps-accuracy">GPS accuracy is approximately {Math.round(gps.location.accuracy)} m; use a clearer signal if you need a more precise position.</p>}
    {error && issues && <p className="inline-error">Live refresh failed. Showing the last successfully loaded incidents.</p>}
    <section className="surface-card live-map-card"><div className="map-count">Visible incidents: <strong>{visible.filter(issue => issue.latitude != null && issue.longitude != null).length}</strong></div>{loading && !issues ? <Loading label="Loading map incidents…" /> : <MapPicker position={null} markers={visible} currentLocation={gps.location} currentLocationAccuracy={gps.location?.accuracy} gpsRecenterKey={gpsRecenterKey} following={gps.tracking} onViewIssue={setSelectedIssue} onAssignIssue={setAssignment} fallbackCenter={INDIA_CENTER} height="clamp(400px, 58vh, 560px)" zoom={INDIA_ZOOM} resetKey={mapResetKey} />}</section>
    <div className="map-legend"><strong>Map Legend:</strong><span><i className="legend-high" />High Priority</span><span><i className="legend-medium" />Medium Priority</span><span><i className="legend-low" />Low Priority</span><span><i className="legend-gps" />My Current Location</span>{includeClosed && <span><i className="legend-history" />Closed history</span>}<span className="legend-source">{lastUpdated ? `Last successful refresh ${new Date(lastUpdated).toLocaleTimeString()}` : 'Waiting for first refresh'} · © OpenStreetMap contributors</span></div>
    {selectedIssue && <ReportDetails issue={selectedIssue} onClose={() => setSelectedIssue(null)} />}
    {assignment && <ReportActionModal item={{ type: 'assign', issue: assignment }} technicians={technicians || []} technicianLoading={technicianLoading} technicianError={technicianError} onClose={() => setAssignment(null)} onUpdated={() => { setAssignment(null); refresh(true).catch(refreshError => toast.error(getError(refreshError, 'Could not refresh live incidents.'))) }} />}
  </div>
}

function CoordinatorQueue({ compact = false }) {
  const { data: issues, loading, error, refresh } = useLiveApi('/issues', compact ? 10000 : 0)
  const { data: rankedIncidents, error: rankingError } =
    useLiveApi('/priority/ranked', 10000)
  const { data: technicians, loading: technicianLoading, error: technicianError } = useLiveApi('/dashboard/technicians', 30000)
  const [query, setQuery] = useState('')
  const [priority, setPriority] = useState('ALL')
  const [status, setStatus] = useState('ALL')
  const [category, setCategory] = useState('ALL')
  const [modal, setModal] = useState(null)
  const allIssues = issues || []
  const rankOrder = new Map((rankedIncidents || [])
    .map((issue, index) => [issue.id, index]))
  const categoryOptions = [...new Set(allIssues.map(issue => issue.category).filter(Boolean))]
  const rows = allIssues.filter(issue => {
    const text = `${issue.id} ${issue.title || ''} ${issue.address || ''} ${issue.reporter?.name || ''}`.toLowerCase()
    return text.includes(query.toLowerCase()) && (priority === 'ALL' || issue.priorityLevel === priority) && (status === 'ALL' || issue.status === status) && (category === 'ALL' || issue.category === category)
  }).sort((left, right) => {
    const leftRank = rankOrder.get(left.id)
    const rightRank = rankOrder.get(right.id)
    if (leftRank != null && rightRank != null) return leftRank - rightRank
    if (leftRank != null) return -1
    if (rightRank != null) return 1
    return new Date(right.reportedAt || 0) - new Date(left.reportedAt || 0)
  }).slice(0, compact ? 6 : undefined)
  if (loading && !issues) return <Loading label="Loading report queue…" />
  if (error && !issues) return <LoadError message={getError(error, 'Could not load the report queue.')} />
  return <div className="queue-wrap">
    <section className="surface-card queue-card">
      <SectionTitle title={compact ? 'Report Management Queue' : 'Report Management Queue'} note={`Showing ${rows.length} of ${allIssues.length} reports`} action={!compact && <button className="text-button" onClick={() => { setQuery(''); setPriority('ALL'); setStatus('ALL'); setCategory('ALL') }}>Reset Filters</button>} />
      {error && <p className="inline-error">Live refresh failed. Showing the most recently loaded reports.</p>}
      {rankingError && <p className="inline-error">Priority-ranked queue is temporarily unavailable; stored backend scores remain visible.</p>}
      <div className="queue-filters"><label className="search-field"><Search size={14} /><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search ID, reporter, street…" /></label><label><Filter size={13} /><select value={category} onChange={event => setCategory(event.target.value)}><option value="ALL">All Categories</option>{categoryOptions.map(item => <option key={item}>{item}</option>)}</select></label><label><select value={priority} onChange={event => setPriority(event.target.value)}><option value="ALL">All Priorities</option>{['HIGH','MEDIUM','LOW'].map(item => <option key={item} value={item}>{item} Priority</option>)}</select></label><label><select value={status} onChange={event => setStatus(event.target.value)}><option value="ALL">All Statuses</option>{STATUS_OPTIONS.map(item => <option key={item} value={item}>{item.replaceAll('_',' ')}</option>)}</select></label><label className="date-filter"><CalendarDays size={13} /><span>Live backend reports</span></label></div>
      <div className="table-scroll"><table className="data-table queue-table"><thead><tr><th>Report ID</th><th>Issue Category</th><th>Reporter</th><th>Location</th><th>Reported</th><th>Automatic Priority</th><th>Status</th><th>Technician</th><th>Actions</th></tr></thead><tbody>
        {rows.map(issue => <tr key={issue.id}><td><ReportId issue={issue} />{issue.canonicalIssue && <small className="linked-id">Linked report</small>}</td><td>{issue.category || issue.title || 'Water loss'}</td><td>{issue.reporter?.name || '—'}</td><td className="location-cell">{issue.address || '—'}</td><td><ReportDate date={issue.reportedAt} /></td><td><PriorityPill value={issue.priorityLevel} /><small>{issue.priorityScore ?? '—'}/100</small></td><td><StatusPill value={issue.status} /></td><td>{issue.status === 'OPEN' ? 'Unassigned' : '—'}</td><td><div className="row-actions"><button onClick={() => setModal({ type: 'details', issue })}>Details</button><button onClick={() => setModal({ type: 'analysis', issue })}>View Priority Analysis</button><button onClick={() => setModal({ type: 'duplicates', issue })}>Duplicates</button>{issue.status === 'OPEN' && !issue.canonicalIssue && <button className="action-strong" onClick={() => setModal({ type: 'assign', issue })}>Assign</button>}</div></td></tr>)}
      </tbody></table></div>
      {!rows.length && <EmptyState icon={ClipboardCheck} title="No matching reports" detail="Try changing the filters or search terms." />}
      {compact && <div className="queue-footer"><span>Showing current backend reports</span><NavLink to="/coordinator/reports">Open full queue <ArrowRight size={13} /></NavLink></div>}
    </section>
    {modal && <ReportActionModal item={modal} technicians={technicians || []} technicianLoading={technicianLoading} technicianError={technicianError} onClose={() => setModal(null)} onUpdated={() => { setModal(null); refresh(true).catch(error => toast.error(getError(error, 'Could not refresh the report queue.'))) }} />}
  </div>
}

function ReportActionModal({ item, technicians, technicianLoading, technicianError, onClose, onUpdated }) {
  const [busy, setBusy] = useState(false)
  const [selectedTech, setSelectedTech] = useState('')
  const [matches, setMatches] = useState(null)
  const [comparisonDetails, setComparisonDetails] = useState([])
  const issue = item.issue
  const close = onClose
  const assign = async () => {
    if (!selectedTech) return toast.error('Select a technician first')
    setBusy(true)
    try { await api.post('/work-orders/assign', { issueId: issue.id, technicianId: Number(selectedTech) }); toast.success('Technician assigned'); onUpdated() }
    catch (error) { toast.error(getError(error, 'Assignment failed')) } finally { setBusy(false) }
  }
  const loadMatches = async () => {
    setBusy(true)
    try {
      const response = await api.get(`/issues/${issue.id}/duplicates`)
      const comparisons = await api.get(`/issues/${issue.id}/duplicate-comparisons`)
      setMatches(response.data)
      setComparisonDetails(comparisons.data)
    }
    catch (error) { toast.error(getError(error, 'Could not load possible matches')) } finally { setBusy(false) }
  }
  const linkDuplicate = async duplicate => {
    setBusy(true)
    try { await api.post('/duplicates/group', { canonicalIssueId: issue.id, duplicateIssueId: duplicate.id }); toast.success('Reports linked to the main incident'); onUpdated() }
    catch (error) { toast.error(getError(error, 'Could not link reports')) } finally { setBusy(false) }
  }
  if (item.type === 'assign') return <Modal title="Assign field technician" subtitle={`Dispatch for ${issue.title || `report ${issue.id}`}`} onClose={close}>
    <div className="context-summary"><ReportId issue={issue} /><PriorityPill value={issue.priorityLevel} /><span>{issue.address}</span></div>
    <form className="form-stack compact-form" onSubmit={event => { event.preventDefault(); assign() }}>
      <label className="field-label">Available technicians<select required className="field-control" value={selectedTech} onChange={event => setSelectedTech(event.target.value)}><option value="">Select a technician</option>{technicians.map(tech => <option value={tech.id} key={tech.id}>{tech.name} · {tech.email}</option>)}</select></label>
      {!technicians.length && <p className="inline-notice">{technicianLoading ? 'Loading technician accounts…' : technicianError ? getError(technicianError, 'Technician accounts could not be loaded.') : 'No technician accounts are available to assign.'}</p>}
      <div className="modal-actions"><Button variant="outline" type="button" onClick={close}>Cancel</Button><Button type="submit" disabled={busy || technicianLoading || Boolean(technicianError) || !technicians.length}>{busy ? 'Assigning…' : 'Assign Work Order'}</Button></div>
    </form>
  </Modal>
  if (item.type === 'analysis') return <Modal title="Automatic Priority Analysis" subtitle={<ReportId issue={issue} />} onClose={close}>
    <PriorityAnalysisPanel issue={issue} />
    <div className="modal-actions"><Button variant="outline" onClick={close}>Close</Button></div>
  </Modal>
  if (item.type === 'duplicates') return <Modal title="Possible duplicate reports" subtitle={`Compare against ${issue.title || `report ${issue.id}`}`} onClose={close}>
    {!matches ? <div className="duplicate-start"><p>Use the backend’s location, category, address and image similarity matching to check for related open reports.</p><Button onClick={loadMatches} disabled={busy}>{busy ? 'Checking…' : 'Find Possible Matches'}</Button></div> : matches.length ? <div className="match-list">{matches.map(candidate => {
      const comparison = comparisonDetails.find(row => row.candidateIssueId === candidate.id)
      return <article key={candidate.id} className="match-card"><div><ReportId issue={candidate} /><PriorityPill value={candidate.priorityLevel} /><strong>{candidate.title || candidate.category}</strong><span>{candidate.address}</span>{comparison && <small className="match-score">Match {Math.round(comparison.combinedScore)}% · GPS {Math.round(comparison.distanceMeters)} m · Address {Math.round(comparison.addressScore)}% · Image {comparison.imageScore == null ? 'not available' : `${Math.round(comparison.imageScore)}%`}</small>}</div><Button variant="dark" disabled={busy} onClick={() => linkDuplicate(candidate)}>Link as duplicate</Button></article>
    })}</div> : <EmptyState icon={CheckCircle2} title="No possible matches" detail="The backend found no similar open reports." />}
  </Modal>
  return <ReportDetails issue={issue} onClose={close} />
}

function PriorityAnalysisPanel({ issue }) {
  const components = [
    ['Category score', issue.categoryScore, 30],
    ['Description severity score', issue.descriptionSeverityScore, 25],
    ['Location sensitivity score', issue.locationSensitivityScore, 20],
    ['Waiting time score', issue.timeElapsedScore, 15],
    ['Confirmed duplicate score', issue.confirmedDuplicateScore, 10]
  ]
  return <section className="priority-analysis">
    <div className="priority-analysis-total"><PriorityPill value={issue.priorityLevel} />
      <strong>{issue.priorityScore ?? '—'} / 100</strong>
      <span>Inferred severity: {issue.inferredSeverity || 'Not calculated'}</span>
    </div>
    <dl>{components.map(([label, score, maximum]) => <div key={label}>
      <dt>{label}</dt><dd>{score ?? '—'} / {maximum}</dd>
    </div>)}
      <div>      <dt>Location source</dt><dd>{issue.locationSensitivityEstimated
        ? 'Estimated from address/landmark keywords; not verified against facility proximity'
        : 'Verified location metadata'}</dd></div>
      <div><dt>Confirmed linked reports</dt>
        <dd>{issue.confirmedDuplicateCount ?? 0}</dd></div>
    </dl>
    <p>{issue.priorityReason
      || 'Automatic priority analysis will appear after the backend recalculates this incident.'}</p>
  </section>
}

function ReportDetails({ issue, onClose }) {
  const [media, setMedia] = useState([])
  const [loading, setLoading] = useState(true)
  const [mediaError, setMediaError] = useState('')
  useEffect(() => { fetchIssueMedia(issue.id).then(setMedia).catch(error => setMediaError(getError(error, 'Could not load report photos'))).finally(() => setLoading(false)) }, [issue.id])
  return <Modal title={issue.title || `Report ${issue.id}`} subtitle={<ReportId issue={issue} />} onClose={onClose} wide>
    <div className="detail-grid"><div className="detail-fields"><p><span>Category</span><strong>{issue.category || '—'}</strong></p><p><span>Priority</span><PriorityPill value={issue.priorityLevel} /></p><p><span>Automatic score</span><strong>{issue.priorityScore ?? '—'} / 100</strong></p><p><span>Status</span><StatusPill value={issue.status} /></p><p><span>Reported</span><strong><ReportDate date={issue.reportedAt} /></strong></p><p><span>Location</span><strong>{issue.address || '—'}</strong></p><p><span>Landmark</span><strong>{issue.landmark || '—'}</strong></p><p><span>Coordinates</span><strong>{issue.latitude ?? '—'}, {issue.longitude ?? '—'}</strong></p></div><div className="detail-description"><h3>Description</h3><p>{issue.description || 'No description provided.'}</p>{issue.latitude != null && issue.longitude != null && <MapPicker position={[issue.latitude, issue.longitude]} height={220} zoom={14} />}</div></div>
    <section className="detail-priority"><h3>Automatic Priority Analysis</h3><PriorityAnalysisPanel issue={issue} /></section>
    <section className="detail-evidence"><h3>Submitted evidence</h3>{loading ? <p>Loading photos…</p> : mediaError ? <p className="form-error">{mediaError}</p> : media.length ? <div className="evidence-grid">{media.map(image => <figure key={image.id}><ImagePreview mediaId={image.id} alt={`${image.evidenceType || 'Issue'} evidence`} /><figcaption>{image.evidenceType?.replaceAll('_',' ') || 'Report photo'}</figcaption></figure>)}</div> : <p>No photos attached to this report.</p>}</section>
  </Modal>
}

function CoordinatorVerification() {
  const { data: orders, loading, error, refresh } = useLiveApi('/dashboard/pending-verifications', 10000)
  const [selected, setSelected] = useState(null)
  const [comment, setComment] = useState('')
  const [media, setMedia] = useState([])
  const [mediaIssueId, setMediaIssueId] = useState(null)
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    if (!selected?.issue?.id) return
    fetchIssueMedia(selected.issue.id).then(images => {
      setMedia(images)
      setMediaIssueId(selected.issue.id)
    }).catch(error => toast.error(getError(error, 'Could not load repair evidence')))
  }, [selected?.id, selected?.issue?.id])
  const verify = async approved => {
    setBusy(true)
    try { await api.post(`/verification/${selected.id}`, { approved, comments: comment }); toast.success(approved ? 'Repair verified and incident closed' : 'Repair returned for follow-up'); setSelected(null); await refresh(true).catch(error => toast.error(getError(error, 'Could not refresh verification data.'))) }
    catch (error) { toast.error(getError(error, 'Verification failed')) } finally { setBusy(false) }
  }
  if (loading && !orders) return <Loading label="Loading verification queue…" />
  if (error && !orders) return <LoadError message={getError(error, 'Could not load the verification queue.')} />
  return <div className="dashboard-page"><PageHeader title="Repair Verification" subtitle="Review technician evidence before closing incidents" />
    <section className="verification-list">{(orders || []).map(order => {
      const itemSelected = selected?.id === order.id
      const currentMedia = itemSelected && mediaIssueId === order.issue?.id ? media : []
      const reported = currentMedia.filter(image => image.evidenceType === 'REPORT')
      const before = currentMedia.filter(image => image.evidenceType === 'BEFORE_REPAIR')
      const after = currentMedia.filter(image => image.evidenceType === 'AFTER_REPAIR')
      return <article className="surface-card verification-card" key={order.id}><div className="verify-head"><div><ReportId issue={order.issue} /><h3>{order.issue?.title || 'Repair verification'}</h3><p>{order.issue?.address || 'Location unavailable'}</p></div><StatusPill value={order.status} /></div><div className="verify-checks"><span className={order.locationVerified ? 'check-ok' : ''}><CheckCircle2 size={14} /> GPS {order.locationVerified ? 'verified' : 'not verified'}</span><span className={order.leakageStopped ? 'check-ok' : ''}><CheckCircle2 size={14} /> Leakage stopped</span><span className={order.pipeChecked ? 'check-ok' : ''}><CheckCircle2 size={14} /> Pipe checked</span></div>
        {itemSelected && <div className="verify-evidence"><div><h4>Citizen report · {reported.length}</h4>{reported.map(image => <ImagePreview key={image.id} mediaId={image.id} alt="Citizen issue report" />)}</div><div><h4>Before repair · {before.length}</h4>{before.map(image => <ImagePreview key={image.id} mediaId={image.id} alt="Before repair" />)}</div><div><h4>After repair · {after.length}</h4>{after.map(image => <ImagePreview key={image.id} mediaId={image.id} alt="After repair" />)}</div></div>}
        <div className="verify-actions"><span>{order.repairNotes || 'No repair notes supplied.'}</span><Button variant="outline" onClick={() => setSelected(itemSelected ? null : order)}>{itemSelected ? 'Hide evidence' : 'Review evidence'}</Button>{itemSelected && <Button onClick={() => verify(true)} disabled={busy || !order.locationVerified || !order.leakageStopped || !order.pipeChecked || !before.length || !after.length}>{busy ? 'Submitting…' : 'Verify & Close'}</Button>}{itemSelected && <Button variant="danger" onClick={() => verify(false)} disabled={busy}>Return for Repair</Button>}</div>
        {itemSelected && <label className="field-label comments-field">Coordinator comments<textarea className="field-control" value={comment} onChange={event => setComment(event.target.value)} placeholder="Add review notes or required follow-up" /></label>}
      </article>
    })}{!orders?.length && <EmptyState icon={ShieldCheck} title="Nothing awaiting verification" detail="Completed repairs appear here when technicians submit them." />}</section>
  </div>
}

function TechnicianDirectory() {
  const { data: technicians, loading, error } = useLiveApi('/dashboard/technicians', 30000)
  const [search, setSearch] = useState('')
  if (loading && !technicians) return <Loading label="Loading field technicians…" />
  if (error && !technicians) return <LoadError message={getError(error, 'Could not load technician data.')} />
  const visible = (technicians || []).filter(person => `${person.name} ${person.email}`.toLowerCase().includes(search.toLowerCase()))
  return <div className="dashboard-page"><PageHeader title="Technician Management" subtitle="Technician accounts eligible for municipal work orders" action={<NavLink className="button button-outline" to="/register?role=TECHNICIAN"><Plus size={14} /> Register technician</NavLink>} />
    <div className="metric-grid metric-grid-four"><StatCard label="Registered Technicians" value={technicians?.length ?? 0} tone="blue" /></div>
    <section className="surface-card directory-panel"><div className="directory-tools"><label className="search-field"><Search size={15} /><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search technician name or email" /></label><span>Dispatch workload is visible on each assignment from the report queue.</span></div><div className="tech-grid">{visible.map(person => <article className="tech-card" key={person.id}><span className="tech-avatar">{person.name?.slice(0,1)}</span><div><span className="tech-code">TECH-{String(person.id).padStart(3,'0')}</span><strong>{person.name}</strong><small>{person.email}</small></div><span className="tech-state"><i />Registered</span></article>)}</div>{!visible.length && <EmptyState icon={UserRound} title="No technicians found" detail="The backend returned no matching technician accounts." />}</section>
  </div>
}

function CoordinatorFeedback() {
  const { data: feedback, loading, error } = useLiveApi('/feedback/all', 30000)
  if (loading && !feedback) return <Loading label="Loading citizen feedback…" />
  if (error && !feedback) return <LoadError message={getError(error, 'Could not load citizen feedback.')} />
  return <div className="dashboard-page">
    <PageHeader title="Citizen Feedback" subtitle="Feedback submitted for completed water issue reports" />
    <section className="surface-card feedback-list">
      {feedback.length ? feedback.map(item => <article key={item.id} className="feedback-card">
        <div><ReportId issue={item.issue} /><h3>{item.issue?.title || 'Water issue'}</h3>
          <p>{item.comments || 'No written comment.'}</p>
          <small>{item.user?.name || 'Citizen'} · <ReportDate date={item.submittedAt} /></small>
        </div>
        <div className="feedback-rating"><span>{item.rating ?? '—'} <Star size={13} fill="currentColor" /></span>
          <small>{item.issueResolved ? 'Resolved' : 'Not fully resolved'}</small>
        </div>
      </article>) : <EmptyState icon={MessageSquareText} title="No citizen feedback yet" detail="Submitted feedback appears here when available from the backend." />}
    </section>
  </div>
}

function AccountProfile({ title, subtitle, roleLabel }) {
  const user = authData()
  const { data: profile, loading, error, refresh } = useLiveApi('/profiles/me', 30000)
  const [phoneNumber, setPhoneNumber] = useState('')
  const [alternatePhoneNumber, setAlternatePhoneNumber] = useState('')
  const [address, setAddress] = useState('')
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  useEffect(() => {
    if (!profile) return
    setPhoneNumber(profile.phoneNumber || '')
    setAlternatePhoneNumber(profile.alternatePhoneNumber || '')
    setAddress(profile.address || '')
  }, [profile])
  const saveProfile = async event => {
    event.preventDefault()
    setSaving(true)
    try {
      await api.put('/profiles/me', { phoneNumber, alternatePhoneNumber, address })
      await refresh(true)
      setEditing(false)
      toast.success('Profile information saved')
    } catch (requestError) {
      toast.error(getError(requestError, 'Could not save profile'))
    } finally {
      setSaving(false)
    }
  }
  return <div className="dashboard-page">
    <PageHeader title={title} subtitle={subtitle} />
    <section className="surface-card profile-card">
      <div className="profile-avatar">{user?.name?.slice(0, 1) || 'A'}</div>
      <div className="profile-details"><span className="page-eyebrow">{roleLabel}</span>
        <h2>{user?.name || 'AquaNova user'}</h2><p>{user?.email || 'Email unavailable'}</p>
        <dl><div><dt>Account role</dt><dd>{user?.role || '—'}</dd></div><div><dt>Account ID</dt><dd>{user?.userId ?? '—'}</dd></div></dl>
        {loading && !profile ? <p className="profile-note">Loading profile…</p> : error && !profile ? <p className="profile-note">{getError(error, 'Could not load profile details.')}</p> :
          editing ? <form className="form-stack" onSubmit={saveProfile}>
            <label>Phone number<input value={phoneNumber} onChange={event => setPhoneNumber(event.target.value)} /></label>
            <label>Alternate phone<input value={alternatePhoneNumber} onChange={event => setAlternatePhoneNumber(event.target.value)} /></label>
            <label>Address<textarea value={address} onChange={event => setAddress(event.target.value)} /></label>
            <div className="modal-actions"><Button type="button" variant="outline" onClick={() => setEditing(false)}>Cancel</Button><Button type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save profile'}</Button></div>
          </form> : <><dl><div><dt>Phone</dt><dd>{profile?.phoneNumber || 'Not configured'}</dd></div><div><dt>Address</dt><dd>{profile?.address || 'Not configured'}</dd></div></dl><Button type="button" variant="outline" onClick={() => setEditing(true)}>Edit contact details</Button></>}
      </div>
    </section>
  </div>
}

function DuplicateQueue() {
  const { data: incidents, loading, error } = useLiveApi('/duplicates/incidents', 10000)
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState(null)
  const rows = (incidents || []).filter(issue => `${issue.id} ${issue.title || ''} ${issue.address || ''}`.toLowerCase().includes(query.toLowerCase()))
  if (loading && !incidents) return <Loading label="Loading duplicate detection queue…" />
  if (error && !incidents) return <LoadError message={getError(error, 'Could not load duplicate detection data.')} />
  return <div className="dashboard-page"><PageHeader title="Intelligent Duplicate Detection Queue" subtitle="Compare unresolved reports using backend location, category, address and image similarity." /><section className="surface-card duplicate-tools"><label className="search-field"><Search size={14} /><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search main incident ID or location" /></label><span>Related reports are linked, never deleted, preserving citizen history.</span></section><div className="duplicate-queue">{rows.map(issue => <article className="surface-card duplicate-queue-row" key={issue.id}><div><span className="duplicate-meta"><ReportId issue={issue} /> · {issue.category || 'Water loss'}</span><strong>{issue.address || issue.title}</strong><small>{issue.title}</small></div><Button variant="dark" onClick={() => setSelected(issue)}><Users size={14} /> Compare & Link</Button></article>)}</div>{!rows.length && <section className="surface-card"><EmptyState icon={Users} title="No main incidents found" detail="The duplicate queue is populated from active canonical backend incidents." /></section>}{selected && <ReportActionModal item={{ type: 'duplicates', issue: selected }} technicians={[]} onClose={() => setSelected(null)} onUpdated={() => setSelected(null)} />}</div>
}

function ServiceAnalytics() {
  const { data, loading, error } = useLiveApi('/dashboard/coordinator', 10000)
  if (loading && !data) return <Loading label="Loading service analytics…" />
  if (error && !data) return <LoadError message={getError(error, 'Could not load service analytics.')} />
  const incidents = data?.incidents || []
  const byCategory = Object.entries(incidents.reduce((acc, issue) => { const name = issue.category || 'Uncategorized'; acc[name] = (acc[name] || 0) + 1; return acc }, {})).map(([category, reports]) => ({ category, reports }))
  const priorityData = [
    { name: 'High', value: data?.highPriority || 0, color: PRIORITY.HIGH },
    { name: 'Medium', value: data?.mediumPriority || 0, color: PRIORITY.MEDIUM },
    { name: 'Low', value: data?.lowPriority || 0, color: PRIORITY.LOW },
    { name: 'Resolved', value: data?.closedIncidents || 0, color: '#2563eb' }
  ].filter(row => row.value > 0)
  const statusData = [
    { name: 'Open', reports: data?.openIncidents || 0 },
    { name: 'Assigned', reports: data?.assignedIncidents || 0 },
    { name: 'In Progress', reports: data?.inProgressIncidents || 0 },
    { name: 'Verification', reports: data?.pendingVerification || 0 },
    { name: 'Resolved', reports: data?.closedIncidents || 0 }
  ]
  return <div className="dashboard-page"><PageHeader title="Service Analytics" subtitle="Live breakdowns from coordinator dashboard data" />
    <Suspense fallback={<Loading label="Loading analytics charts…" />}><AnalyticsCharts categories={byCategory} priorities={priorityData} statuses={statusData} /></Suspense>
  </div>
}

function CoordinatorRoutes() {
  return <Routes><Route index element={<CoordinatorOverview />} /><Route path="map" element={<CoordinatorMap />} /><Route path="reports" element={<CoordinatorQueue />} /><Route path="duplicates" element={<DuplicateQueue />} /><Route path="technicians" element={<TechnicianDirectory />} /><Route path="verification" element={<CoordinatorVerification />} /><Route path="analytics" element={<ServiceAnalytics />} /><Route path="feedback" element={<CoordinatorFeedback />} /><Route path="notifications" element={<NotificationHistory />} /><Route path="profile" element={<AccountProfile title="My Profile" subtitle="Account details for your signed-in coordinator" roleLabel="SERVICE COORDINATOR" />} /><Route path="*" element={<Navigate to="/coordinator" replace />} /></Routes>
}

function CitizenOverview() {
  const { data, loading, error } = useLiveApi('/dashboard/citizen', 10000)
  const navigate = useNavigate()
  if (loading && !data) return <Loading label="Loading citizen dashboard…" />
  if (error && !data) return <LoadError message={getError(error, 'Could not load your citizen dashboard.')} />
  const reports = data?.reports || []
  const user = authData()
  const inProgressReports = reports.filter(issue => issue.status === 'IN_PROGRESS').length
  return <div className="dashboard-page"><PageHeader eyebrow="COMMUNITY PORTAL" title={`Welcome back, ${user?.name || 'AquaNova user'}`} subtitle="Track your reports and help protect your local water network." action={<button className="button button-cyan" onClick={() => navigate('/citizen/report')}><Plus size={15} /> Report an Issue</button>} />
    <div className="citizen-banner"><div><span className="promo-kicker">EVERY DROP MATTERS</span><h2>See water loss? Let your community know.</h2><p>Share the location and a photo. Your report goes directly to municipal response teams.</p><button className="button button-cyan" onClick={() => navigate('/citizen/report')}>Create a water report <ArrowRight size={15} /></button></div><figure className="citizen-banner-photo"><img src="/water-network.jpg" alt="Water treatment facility in Bengaluru, India" /><figcaption className="photo-credit">Vraj Acharya / WELL Labs · CC BY-SA 4.0</figcaption></figure></div>
    <div className="metric-grid metric-grid-four"><StatCard label="Total Reports" value={data?.totalReports} tone="blue" /><StatCard label="Active Reports" value={data?.activeReports} tone="orange" /><StatCard label="In Progress" value={inProgressReports} tone="cyan" /><StatCard label="Resolved Reports" value={data?.closedReports} tone="green" /></div>
    <section className="surface-card citizen-map-preview"><SectionTitle title="Your Water Map" note="Only your own reported incidents are shown" action={<NavLink to="/citizen/map">Open map <ArrowRight size={13} /></NavLink>} /><MapPicker markers={reports} fallbackCenter={INDIA_CENTER} height={260} zoom={INDIA_ZOOM} /></section>
    <section className="surface-card citizen-reports"><SectionTitle title="Recent Reports" note="Live status from the municipal repair workflow" action={<NavLink to="/citizen/reports">View all <ArrowRight size={13} /></NavLink>} />{reports.length ? <ReportRows issues={reports.slice(0,5)} citizen /> : <EmptyState icon={ClipboardCheck} title="No reports yet" detail="Your submitted water issue reports will appear here." action={<button className="button button-outline" onClick={() => navigate('/citizen/report')}>Report an issue</button>} />}</section>
  </div>
}

function CitizenMap() {
  const { data: reports, loading, error, lastUpdated } = useLiveApi('/issues/my-reports', 10000)
  if (loading && !reports) return <Loading label="Loading your incident locations…" />
  if (error && !reports) return <LoadError message={getError(error, 'Could not load your incident map.')} />
  return <div className="dashboard-page"><PageHeader title="My Water Map" subtitle="Your own reports with their current priority and status." /><section className="surface-card citizen-live-map"><MapPicker markers={reports || []} fallbackCenter={INDIA_CENTER} height={490} zoom={INDIA_ZOOM} /><div className="map-legend"><strong>{(reports || []).filter(issue => issue.latitude != null && issue.longitude != null).length} mapped reports</strong><span><i className="legend-high" />High</span><span><i className="legend-medium" />Medium</span><span><i className="legend-low" />Low</span><span className="legend-source">{lastUpdated ? `Last updated ${new Date(lastUpdated).toLocaleTimeString()}` : 'Waiting for first refresh'}</span></div></section></div>
}

function ReportRows({ issues, citizen = false }) {
  const [feedbacks, setFeedbacks] = useState([])
  const [feedbackError, setFeedbackError] = useState('')
  const [selected, setSelected] = useState(null)
  useEffect(() => {
    if (!citizen) return
    api.get('/feedback/my-feedback').then(response => setFeedbacks(response.data)).catch(error => {
      setFeedbackError(getError(error, 'Could not load feedback status.'))
      toast.error(getError(error, 'Could not load feedback status.'))
    })
  }, [citizen])
  const sentFor = new Set(feedbacks.map(entry => entry.issue?.id).filter(Boolean))
  return <div className="table-scroll">{feedbackError && citizen && <p className="inline-error">{feedbackError} Feedback actions are disabled until status can be confirmed.</p>}<table className="data-table citizen-table"><thead><tr><th>Report ID</th><th>Water issue</th><th>Location</th><th>Priority</th><th>Status</th><th>Reported</th>{citizen && <th>Action</th>}</tr></thead><tbody>{issues.map(issue => <tr key={issue.id}><td><ReportId issue={issue} /></td><td><strong>{issue.title || issue.category}</strong><small>{issue.category || 'Water loss'}</small></td><td>{issue.address || '—'}</td><td><PriorityPill value={issue.priorityLevel} /></td><td><StatusPill value={issue.status} /></td><td><ReportDate date={issue.reportedAt} /></td>{citizen && <td>{issue.status === 'CLOSED' && !sentFor.has(issue.id) ? <button className="row-link" disabled={Boolean(feedbackError)} onClick={() => setSelected(issue)}>{feedbackError ? 'Status unavailable' : 'Give feedback'}</button> : <button className="row-link" onClick={() => setSelected(issue)}>{sentFor.has(issue.id) ? 'View report' : 'Track report'}</button>}</td>}</tr>)}</tbody></table>{selected && (selected.status === 'CLOSED' && !sentFor.has(selected.id) ? <FeedbackDialog issue={selected} onClose={() => setSelected(null)} onSent={item => { setFeedbacks(prev => [...prev, item]); setSelected(null) }} /> : <ReportDetails issue={selected} onClose={() => setSelected(null)} />)}</div>
}

function CitizenReports({ onlyFeedback = false }) {
  const { data, loading, error } = useLiveApi(onlyFeedback ? '/feedback/my-feedback' : '/issues/my-reports', 10000)
  if (loading && !data) return <Loading label="Loading your reports…" />
  if (error && !data) return <LoadError message={getError(error, 'Could not load your reports.')} />
  if (onlyFeedback) return <div className="dashboard-page"><PageHeader title="My Feedback" subtitle="Your submitted repair follow-up responses" /><section className="surface-card feedback-list">{data?.length ? data.map(item => <article key={item.id} className="feedback-card"><div><ReportId issue={item.issue} /><h3>{item.issue?.title || 'Water issue'}</h3><p>{item.comments || 'No written comment.'}</p></div><div className="feedback-rating"><span>{item.rating} <Star size={13} fill="currentColor" /></span><small>{item.issueResolved ? 'Resolved' : 'Not fully resolved'}</small></div></article>) : <EmptyState icon={MessageSquareText} title="No feedback submitted" detail="After an issue is verified as resolved, you can share your experience." />}</section></div>
  return <div className="dashboard-page"><PageHeader title="My Reports" subtitle="Follow the status and location of your submitted water reports" /><section className="surface-card"><SectionTitle title="Report tracking" note={`${data?.length || 0} reports returned by the backend`} />{data?.length ? <ReportRows issues={data} citizen /> : <EmptyState icon={ClipboardCheck} title="No reports yet" detail="Your submitted issue reports will appear here." />}</section></div>
}

function FeedbackDialog({ issue, onClose, onSent }) {
  const [rating, setRating] = useState(0)
  const [comments, setComments] = useState('')
  const [resolved, setResolved] = useState(true)
  const [busy, setBusy] = useState(false)
  const submit = async event => {
    event.preventDefault()
    if (!rating) return toast.error('Choose a rating to continue')
    if (!resolved && comments.trim().length < 10) {
      return toast.error('Explain in at least 10 characters why the problem still exists')
    }
    setBusy(true)
    try { const response = await api.post(`/feedback/${issue.id}`, { rating, comments, issueResolved: resolved }); toast.success('Thank you for sharing your feedback'); onSent(response.data) }
    catch (error) { toast.error(getError(error, 'Could not submit feedback')) } finally { setBusy(false) }
  }
  return <Modal title="How was the repair?" subtitle={<ReportId issue={issue} />} onClose={onClose}><form className="form-stack" onSubmit={submit}><label className="field-label">Your rating<div className="star-picker">{[1,2,3,4,5].map(value => <button type="button" key={value} aria-label={`${value} stars`} onClick={() => setRating(value)}><Star size={24} fill={value <= rating ? 'currentColor' : 'none'} /></button>)}</div></label><label className="field-label">Was the water issue resolved?<select className="field-control" value={resolved ? 'yes' : 'no'} onChange={event => setResolved(event.target.value === 'yes')}><option value="yes">Yes, the issue is resolved</option><option value="no">No, it still needs attention</option></select></label><label className="field-label">Comments<textarea className="field-control" value={comments} onChange={event => setComments(event.target.value)} placeholder="Share any details about the repair" /></label><div className="modal-actions"><Button variant="outline" type="button" onClick={onClose}>Cancel</Button><Button type="submit" disabled={busy}>{busy ? 'Sending…' : 'Submit Feedback'}</Button></div></form></Modal>
}

function ReportIssue() {
  const navigate = useNavigate()
  const [form, setForm] = useState({ title: '', description: '', category: 'Pipeline Leakage', latitude: '', longitude: '', address: '', landmark: '' })
  const gps = useBrowserLocation()
  const [step, setStep] = useState(1)
  const [photos, setPhotos] = useState([])
  const [busy, setBusy] = useState(false)
  const [photoBusy, setPhotoBusy] = useState(false)
  const [photoProgress, setPhotoProgress] = useState(0)
  const [photoError, setPhotoError] = useState('')
  const [geoBusy, setGeoBusy] = useState(false)
  const [geoAccuracy, setGeoAccuracy] = useState(null)
  const [positionZoom, setPositionZoom] = useState(VIJAYAWADA_ZOOM)
  const [reverseGeocodeError, setReverseGeocodeError] = useState('')
  const [dragging, setDragging] = useState(false)
  const [locationConfirmed, setLocationConfirmed] = useState(false)
  const [submitted, setSubmitted] = useState(null)
  const fileInput = useRef(null)
  const locationRevision = useRef(0)
  const addressRevision = useRef(0)
  const latitude = Number(form.latitude)
  const longitude = Number(form.longitude)
  const hasCoordinates = form.latitude.trim() !== '' && form.longitude.trim() !== '' && Number.isFinite(latitude) && latitude >= -90 && latitude <= 90 && Number.isFinite(longitude) && longitude >= -180 && longitude <= 180
  const position = hasCoordinates ? [latitude, longitude] : null
  const chooseLocation = (lat, lng, address) => {
    locationRevision.current += 1
    setForm(current => ({
      ...current,
      latitude: lat.toFixed(6),
      longitude: lng.toFixed(6),
      ...(address !== undefined ? { address } : {})
    }))
    setGeoAccuracy(null)
    setLocationConfirmed(false)
    setReverseGeocodeError('')
  }
  const chooseSearchResult = result => {
    const lat = Number(result.latitude)
    const lng = Number(result.longitude)
    if (!Number.isFinite(lat) || lat < -90 || lat > 90
        || !Number.isFinite(lng) || lng < -180 || lng > 180) {
      return toast.error('The address result does not contain valid coordinates.')
    }
    addressRevision.current += 1
    chooseLocation(lat, lng, result.displayName)
    setPositionZoom(16)
  }
  const useMyLocation = async () => {
    const locationRevisionAtStart = locationRevision.current
    const addressRevisionAtStart = addressRevision.current
    setGeoBusy(true)
    try {
      const current = await gps.getCurrentLocation()
      if (locationRevision.current !== locationRevisionAtStart) return
      const addressChangedDuringCapture =
        addressRevision.current !== addressRevisionAtStart
      chooseLocation(
        current.latitude,
        current.longitude,
        addressChangedDuringCapture ? undefined : '')
      const selectedLocationRevision = locationRevision.current
      setGeoAccuracy(current.accuracy)
      setPositionZoom(16)
      if (current.accuracy > 100) {
        toast.error(`GPS accuracy is approximately ${Math.round(current.accuracy)} m. Review the pin carefully.`)
      }
      try {
        const response = await api.get('/geocoding/reverse', {
          params: {
            latitude: current.latitude,
            longitude: current.longitude
          }
        })
        const resolvedAddress = response.data.displayName
        if (locationRevision.current === selectedLocationRevision
            && addressRevision.current === addressRevisionAtStart
            && typeof resolvedAddress === 'string') {
          if (resolvedAddress.length <= 255) {
            addressRevision.current += 1
            setForm(previous => ({
              ...previous,
              address: resolvedAddress
            }))
          } else {
            setReverseGeocodeError(
              'GPS coordinates were selected. Enter a shorter incident address manually.')
          }
        }
      } catch (reverseError) {
        if (locationRevision.current === selectedLocationRevision
            && addressRevision.current === addressRevisionAtStart) {
          setReverseGeocodeError(
            getError(reverseError,
              'GPS coordinates were selected, but the address could not be resolved. Enter the incident address manually.'))
        }
      }
      toast.success('Current GPS coordinates selected. Confirm the incident location before continuing.')
    } catch (locationError) {
      toast.error(locationError.message)
    } finally {
      setGeoBusy(false)
    }
  }
  const selectPhotos = selectedFiles => {
    const selected = Array.from(selectedFiles || [])
    if (!selected.length) return
    if (selected.some(selectedFile => !['image/jpeg', 'image/png'].includes(selectedFile.type))) {
      toast.error('Choose a JPG or PNG photograph.')
      if (fileInput.current) fileInput.current.value = ''
      return
    }
    if (selected.some(selectedFile => selectedFile.size > 10 * 1024 * 1024)) {
      toast.error('Photos must be 10 MB or smaller.')
      if (fileInput.current) fileInput.current.value = ''
      return
    }
    setPhotos(selected.map((selectedFile, index) => ({
      id: `${Date.now()}-${index}-${selectedFile.name}`,
      file: selectedFile,
      uploaded: false
    })))
    setPhotoError('')
  }
  const confirmLocation = () => {
    if (!form.address.trim()) return toast.error('Enter a street address or landmark.')
    if (!hasCoordinates) return toast.error('Select valid latitude and longitude coordinates.')
    setLocationConfirmed(true)
    toast.success('Incident location confirmed.')
  }
  const continueStep = () => {
    if (step === 1 && (!form.title.trim() || !form.category)) {
      return toast.error('Enter an issue title and category to continue.')
    }
    if (step === 2 && (!form.address.trim() || !hasCoordinates || !locationConfirmed)) {
      return toast.error('Enter an address, select valid coordinates and confirm the location.')
    }
    setStep(current => Math.min(4, current + 1))
  }
  const uploadReportPhoto = async issue => {
    for (let index = 0; index < photos.length; index++) {
      const photo = photos[index]
      if (photo.uploaded) continue
      const body = new FormData()
      body.append('file', photo.file)
      await api.post(`/media/report/${issue.id}`, body, {
        onUploadProgress: event => {
          if (event.total) {
            setPhotoProgress(Math.round((index + event.loaded / event.total) * 100 / photos.length))
          }
        }
      })
      setPhotos(current => current.map(item => item.id === photo.id
        ? { ...item, uploaded: true } : item))
      setPhotoProgress(Math.round((index + 1) * 100 / photos.length))
    }
  }
  const retryPhotoUpload = async () => {
    if (!submitted || !photos.some(photo => !photo.uploaded)) return
    setPhotoBusy(true)
    setPhotoProgress(0)
    setPhotoError('')
    try {
      await uploadReportPhoto(submitted)
      setPhotoError('')
      toast.success('All selected report photographs uploaded.')
    } catch (error) {
      const message = getError(error, 'Report created, but photograph upload failed.')
      setPhotoError(message)
      toast.error(message)
    } finally { setPhotoBusy(false) }
  }
  const submit = async event => {
    event.preventDefault()
    if (step !== 4) return
    if (!locationConfirmed || !hasCoordinates || !form.address.trim()) {
      setStep(2)
      return toast.error('Confirm the incident location before submitting.')
    }
    setBusy(true)
    try {
      const response = await api.post('/issues', { ...form, latitude: Number(form.latitude), longitude: Number(form.longitude) })
      const issue = response.data
      setSubmitted(issue)
      if (photos.length) {
        try {
          await uploadReportPhoto(issue)
        } catch (error) {
          const message = getError(error, 'Report created, but one or more photograph uploads failed.')
          setPhotoError(message)
          toast.error(`${message} Retry to upload remaining photographs without creating another report.`)
          return
        }
      }
      toast.success('Your water loss report has been submitted')
    } catch (error) { toast.error(getError(error, 'Could not submit the report')) } finally { setBusy(false) }
  }
  const removePhoto = photoId => {
    setPhotos(current => photoId
      ? current.filter(photo => photo.id !== photoId)
      : [])
    setPhotoError('')
    setPhotoProgress(0)
    if (fileInput.current) fileInput.current.value = ''
  }
  const photosUploaded = photos.length > 0 && photos.every(photo => photo.uploaded)
  if (submitted) return <div className="dashboard-page"><section className="submitted-card surface-card"><span className="submitted-check"><Check size={24} /></span><span className="page-eyebrow">REPORT RECEIVED</span><h1>Thank you for reporting this issue.</h1><p>Your report has been submitted to the municipal response team.</p><div className="submitted-id"><ReportId issue={submitted} /><StatusPill value={submitted.status} /></div>{photos.length > 0 && photoError && <div className="photo-retry"><p>{photoError} This report will not be recreated.</p><Button variant="outline" onClick={retryPhotoUpload} disabled={photoBusy}>{photoBusy ? `Uploading ${photoProgress}%…` : 'Retry remaining photo uploads'}</Button></div>}{photosUploaded && <p className="form-success">All report photographs uploaded successfully.</p>}{photos.length > 0 && photoBusy && <progress className="upload-progress" value={photoProgress} max="100" />}{photos.map(photo => <div className="photo-preview-item" key={photo.id}><LocalPhotoPreview file={photo.file} onRemove={!photo.uploaded && !photoBusy ? () => removePhoto(photo.id) : undefined} /><small>{photo.uploaded ? 'Uploaded to report' : 'Not uploaded yet'}</small></div>)}<div className="submitted-actions"><button className="button button-outline" onClick={() => { setSubmitted(null); setStep(1); setForm({ title:'',description:'',category:'Pipeline Leakage',latitude:'',longitude:'',address:'',landmark:'' }); removePhoto(); setLocationConfirmed(false) }}>Submit another report</button><button className="button button-cyan" onClick={() => navigate('/citizen/reports')}>Track my report <ArrowRight size={15} /></button></div></section></div>
  const steps = ['Issue details', 'Location', 'Photograph', 'Review & submit']
  return <div className="dashboard-page"><PageHeader title="Report a Water Issue" subtitle="Share a precise location and clear details to help crews respond faster." />
    <section className="surface-card report-wizard">
      <ol className="report-steps">{steps.map((label, index) => <li key={label} className={step === index + 1 ? 'current' : step > index + 1 ? 'complete' : ''}><span>{step > index + 1 ? <Check size={13} /> : index + 1}</span><strong>{label}</strong></li>)}</ol>
      {step === 1 && <section className="report-form-card"><SectionTitle title="Issue details" note="Describe what you observed." /><p className="priority-auto-note">Incident priority is automatically calculated by AquaNova based on reported conditions, location sensitivity, elapsed time and confirmed related reports.</p><div className="form-fields"><label>Issue title<input required maxLength={255} value={form.title} onChange={event => setForm({ ...form, title: event.target.value })} placeholder="e.g. Water leaking from a pipe" /></label><label>Issue category<select value={form.category} onChange={event => setForm({ ...form, category: event.target.value })}>{['Broken Pipeline','Pipeline Leakage','Overflowing Water Tank','Public Tap Leakage','Minor Water Wastage','Other'].map(value => <option key={value}>{value}</option>)}</select></label><label>Description<textarea maxLength={2000} value={form.description} onChange={event => setForm({ ...form, description: event.target.value })} placeholder="Describe what you observed, how severe it seems and any nearby landmarks" /></label></div></section>}
      {step === 2 && <section className="report-form-card location-step">
        <SectionTitle title="Confirm the incident location" note="Choose the actual incident location, not the map's regional fallback." />
        <div className="form-fields"><label>Full incident address<input required maxLength={255} value={form.address} onChange={event => { addressRevision.current += 1; setForm(current => ({ ...current, address: event.target.value })); setLocationConfirmed(false); setReverseGeocodeError('') }} placeholder="Street, neighbourhood, city" /></label><label>Nearby landmark <span className="optional-label">Optional</span><input value={form.landmark} onChange={event => { setForm(current => ({ ...current, landmark: event.target.value })); setLocationConfirmed(false) }} placeholder="A nearby building or public place" /></label></div>
        <AddressSearch onSelect={chooseSearchResult} disabled={geoBusy} />
        {reverseGeocodeError && <p className="location-geocode-warning" role="status">{reverseGeocodeError}</p>}
        <div className="location-heading"><div><strong><MapPin size={15} /> Pin the exact location</strong><small>Drag the marker or click the map. Vijayawada is only a viewing fallback.</small></div><Button type="button" variant="outline" className="gps-button" onClick={useMyLocation} disabled={geoBusy}><LocateFixed size={14} />{geoBusy ? 'Locating…' : 'Use My Current Location'}</Button></div>
        {gps.error && <p className="inline-error gps-error" role="status">{gps.error}</p>}
        <MapPicker position={position} positionZoom={positionZoom} positionAccuracy={geoAccuracy} currentLocation={gps.location} currentLocationAccuracy={gps.location?.accuracy} gpsRecenterKey={positionZoom} onPick={chooseLocation} fallbackCenter={VIJAYAWADA_CENTER} height={330} zoom={VIJAYAWADA_ZOOM} />
        <div className="coordinates-row"><label>Latitude<input type="number" min="-90" max="90" step="any" value={form.latitude} onChange={event => { setForm(current => ({ ...current, latitude: event.target.value })); setGeoAccuracy(null); setLocationConfirmed(false) }} placeholder="Select on map or use GPS" /></label><label>Longitude<input type="number" min="-180" max="180" step="any" value={form.longitude} onChange={event => { setForm(current => ({ ...current, longitude: event.target.value })); setGeoAccuracy(null); setLocationConfirmed(false) }} placeholder="Select on map or use GPS" /></label></div>
        {gps.location && <p className="gps-accuracy">Current device GPS: {gps.location.latitude.toFixed(6)}, {gps.location.longitude.toFixed(6)} · accuracy about {Math.round(gps.location.accuracy)} m · captured {new Date(gps.location.timestamp).toLocaleTimeString()}.</p>}
        {geoAccuracy != null && <p className="gps-accuracy">Selected incident pin was set from GPS with approximately {Math.round(geoAccuracy)} m accuracy. Move it if the incident is elsewhere.</p>}
        <div className="confirm-location-row"><Button type="button" variant={locationConfirmed ? 'cyan' : 'outline'} onClick={confirmLocation} disabled={!hasCoordinates}>{locationConfirmed ? <><Check size={14} /> Location confirmed</> : 'Confirm Location'}</Button>{!locationConfirmed && <span>Confirm the pin to continue. No fallback coordinates will be submitted.</span>}</div>
      </section>}
      {step === 3 && <section className="photo-step"><SectionTitle title="Add photographs" note="Clear JPG or PNG photos help the response team understand the issue." /><div className={`photo-drop ${photos.length ? 'has-file' : ''} ${dragging ? 'dragging' : ''}`} role="button" tabIndex={0} onClick={() => fileInput.current?.click()} onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') fileInput.current?.click() }} onDragOver={event => { event.preventDefault(); setDragging(true) }} onDragLeave={() => setDragging(false)} onDrop={event => { event.preventDefault(); setDragging(false); selectPhotos(event.dataTransfer.files) }}><input ref={fileInput} type="file" multiple accept="image/jpeg,image/png" onChange={event => selectPhotos(event.target.files)} /><Upload size={23} /><strong>Drop JPG or PNG photos here, or browse files</strong><small>Each photo can be up to 10 MB. Photos are optional.</small></div>{photos.map(photo => <div className="photo-preview-item" key={photo.id}><LocalPhotoPreview file={photo.file} onRemove={() => removePhoto(photo.id)} /><small>Ready to upload</small></div>)}</section>}
      {step === 4 && <section className="review-step"><SectionTitle title="Review your report" note="Check the details and confirmed location before submitting." /><p className="priority-auto-note">Incident priority is automatically calculated by AquaNova based on reported conditions, location sensitivity, elapsed time and confirmed related reports.</p><dl><div><dt>Issue</dt><dd>{form.title}</dd></div><div><dt>Category</dt><dd>{form.category}</dd></div><div><dt>Description</dt><dd>{form.description || 'No description provided.'}</dd></div><div><dt>Location</dt><dd>{form.address}{form.landmark && <><br />Landmark: {form.landmark}</>}<br />{form.latitude}, {form.longitude} · {locationConfirmed ? 'Confirmed' : 'Not confirmed'}</dd></div><div><dt>Photographs</dt><dd>{photos.length ? photos.map(photo => <span className="review-photo-name" key={photo.id}>{photo.file.name}</span>) : 'No photos attached'}</dd></div></dl>{photos.map(photo => <div className="photo-preview-item" key={photo.id}><LocalPhotoPreview file={photo.file} onRemove={() => removePhoto(photo.id)} /></div>)}</section>}
      <div className="wizard-actions">{step > 1 ? <Button type="button" variant="outline" onClick={() => setStep(current => current - 1)} disabled={busy}><ChevronLeft size={14} /> Back</Button> : <Button type="button" variant="outline" onClick={() => navigate('/citizen')} disabled={busy}>Cancel</Button>}{step < 4 ? <Button type="button" onClick={continueStep}><span>{step === 3 ? (photos.length ? 'Review report' : 'Skip photos & review') : 'Continue'}</span><ChevronRight size={14} /></Button> : <form onSubmit={submit}><Button type="submit" disabled={busy || !locationConfirmed}>{busy ? 'Submitting report…' : 'Submit Water Loss Report'} <ArrowRight size={15} /></Button></form>}</div>
    </section>
  </div>
}

function CitizenRoutes() {
  return <Routes><Route index element={<CitizenOverview />} /><Route path="report" element={<ReportIssue />} /><Route path="reports" element={<CitizenReports />} /><Route path="map" element={<CitizenMap />} /><Route path="feedback" element={<CitizenReports onlyFeedback />} /><Route path="notifications" element={<NotificationHistory />} /><Route path="profile" element={<AccountProfile title="My Profile" subtitle="Account details for your signed-in citizen account" roleLabel="CITIZEN REPORTER" />} /><Route path="*" element={<Navigate to="/citizen" replace />} /></Routes>
}

function TechnicianOverview() {
  const { data, setData, loading, error, refresh } = useLiveApi('/dashboard/technician', 10000)
  const location = useLocation()
  const gps = useBrowserLocation()
  const [selectedId, setSelectedId] = useState(null)
  const [media, setMedia] = useState([])
  const [mediaOrderId, setMediaOrderId] = useState(null)
  const [mediaError, setMediaError] = useState('')
  const [notes, setNotes] = useState('')
  const [leakageStopped, setLeakageStopped] = useState(false)
  const [pipeChecked, setPipeChecked] = useState(false)
  const [busy, setBusy] = useState(false)
  const [completionError, setCompletionError] = useState('')
  const [gpsCaptureBusy, setGpsCaptureBusy] = useState(false)
  const [capturedGps, setCapturedGps] = useState(null)
  const [uploadStatus, setUploadStatus] = useState(null)
  const orders = data?.workOrders || []
  const active = orders.find(item => item.id === selectedId) || orders[0]
  const activeOrderId = active?.id
  const activeIssueId = active?.issue?.id
  const repairGps = capturedGps && activeOrderId != null
    && capturedGps.workOrderId === activeOrderId
    ? capturedGps.location : null
  const loadMedia = useCallback(() => fetchWorkOrderMedia(activeIssueId), [activeIssueId])
  useEffect(() => {
    const target = location.hash.slice(1)
    if (!['repair-evidence', 'gps-verification', 'repair-checklist'].includes(target)) return undefined
    const frame = window.requestAnimationFrame(() => {
      document.getElementById(target)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    })
    return () => window.cancelAnimationFrame(frame)
  }, [activeOrderId, active?.status, location.hash])
  useEffect(() => {
    let active = true
    loadMedia().then(images => {
      if (active) {
        setMedia(images)
        setMediaOrderId(activeOrderId)
        setMediaError('')
      }
    }).catch(error => {
      if (active) {
        setMediaError(getError(error, 'Could not load repair photographs'))
        toast.error(getError(error, 'Could not load repair photographs'))
      }
    })
    return () => { active = false }
  }, [activeOrderId, loadMedia])
  if (loading && !data) return <Loading label="Loading field work orders…" />
  if (error && !data) return <LoadError message={getError(error, 'Could not load assigned work orders.')} />
  const currentMedia = mediaOrderId === activeOrderId ? media : []
  const retryMedia = async () => {
    try {
      setMedia(await loadMedia())
      setMediaOrderId(activeOrderId)
      setMediaError('')
    } catch (error) {
      setMediaError(getError(error, 'Could not load repair photographs'))
    }
  }
  const uploads = currentMedia.filter(image => image.evidenceType === 'BEFORE_REPAIR').length
  const afterUploads = currentMedia.filter(image => image.evidenceType === 'AFTER_REPAIR').length
  const begin = async () => {
    setBusy(true)
    try {
      const { data: startedOrder } = await api.put(`/work-orders/${active.id}/start`)
      setSelectedId(startedOrder.id)
      setData(current => current ? {
        ...current,
        workOrders: [
          startedOrder,
          ...(current.workOrders || []).filter(order =>
            order.id !== startedOrder.id)
        ]
      } : current)
      await refresh(true)
      toast.success('Repair started')
    }
    catch (error) { toast.error(getError(error, 'Could not start repair')) } finally { setBusy(false) }
  }
  const upload = async (evidenceType, selectedFiles) => {
    const files = Array.from(selectedFiles || [])
    if (!files.length) return
    if (files.some(file => !['image/jpeg', 'image/png'].includes(file.type))) {
      return toast.error('Choose JPG or PNG photographs.')
    }
    if (files.some(file => file.size > 10 * 1024 * 1024)) {
      return toast.error('Each photo must be 10 MB or smaller.')
    }
    setBusy(true)
    let uploaded = 0
    setUploadStatus({ evidenceType, uploaded, total: files.length, percent: 0 })
    try {
      for (const file of files) {
        const body = new FormData()
        body.append('file', file)
        await api.post(`/media/repair/${active.id}?evidenceType=${evidenceType}`, body, {
          onUploadProgress: event => {
            const fileProgress = event.total ? event.loaded / event.total : 0
            setUploadStatus({
              evidenceType,
              uploaded,
              total: files.length,
              percent: Math.min(100, Math.round(((uploaded + fileProgress) / files.length) * 100))
            })
          }
        })
        uploaded++
        setUploadStatus({
          evidenceType, uploaded, total: files.length,
          percent: Math.round((uploaded / files.length) * 100)
        })
      }
      toast.success(`${uploaded} ${evidenceType === 'BEFORE_REPAIR' ? 'before' : 'after'} repair photo${uploaded === 1 ? '' : 's'} uploaded`)
      return true
    } catch (error) {
      toast.error(`Uploaded ${uploaded} of ${files.length} selected photos. ${getError(error, 'The remaining photo upload failed.')}`)
      return false
    } finally {
      try {
        setMedia(await loadMedia())
        setMediaOrderId(activeOrderId)
        setMediaError('')
      }
      catch (error) {
        setMediaError(getError(error, 'Could not refresh repair photographs'))
        toast.error(getError(error, 'Could not refresh repair photographs'))
      }
      setBusy(false)
      setUploadStatus(null)
    }
  }
  const captureRepairLocation = async () => {
    setGpsCaptureBusy(true)
    setCompletionError('')
    try {
      const location = await gps.getCurrentLocation()
      setCapturedGps({ workOrderId: activeOrderId, location })
      if (location.accuracy > 100) {
        setCompletionError(`GPS accuracy is approximately ${Math.round(location.accuracy)} m. Move to a clearer area and capture again if possible.`)
      }
    } catch (locationError) {
      setCompletionError(locationError.message)
      toast.error(locationError.message)
    } finally {
      setGpsCaptureBusy(false)
    }
  }
  const saveCompletion = async event => {
    event.preventDefault()
    setCompletionError('')
    if (!leakageStopped || !pipeChecked) return toast.error('Complete both repair checklist items before submission')
    if (!uploads || !afterUploads) return toast.error('Before and after repair photos are required')
    if (!repairGps) return toast.error('Capture your current GPS location before submitting the repair.')
    setBusy(true)
    try {
      const response = await api.post(`/work-orders/${active.id}/submit-completion`, {
        repairNotes: notes,
        latitude: repairGps.latitude,
        longitude: repairGps.longitude,
        gpsAccuracyMeters: repairGps.accuracy,
        leakageStopped,
        pipeChecked
      })
      setData(current => ({ ...current, workOrders: current.workOrders.map(item => item.id === response.data.id ? response.data : item) }))
      await refresh(true)
      toast.success('Repair evidence submitted for coordinator verification')
    } catch (error) {
      const message = getError(error, 'Could not submit repair completion')
      setCompletionError(message)
      toast.error(message)
    } finally {
      setBusy(false)
    }
  }
  if (!active) return <TechnicianEmpty data={data} />
  const started = active.status === 'IN_PROGRESS'
  const completed = ['PENDING_VERIFICATION','VERIFIED'].includes(active.status)
  const position = active.issue?.latitude != null && active.issue?.longitude != null ? [active.issue.latitude, active.issue.longitude] : null
  return <div className="dashboard-page technician-dashboard">
    <PageHeader title="Field Technician Workspace" subtitle="Your assigned repairs, field evidence and location verification" />
    <div className="metric-grid metric-grid-five"><StatCard label="Total Work Orders" value={data?.totalAssignments} tone="blue" /><StatCard label="Awaiting Start" value={data?.assigned} tone="orange" /><StatCard label="In Progress" value={data?.inProgress} tone="cyan" /><StatCard label="Pending Verification" value={data?.pendingVerification} tone="green" /><StatCard label="Verified Repairs" value={data?.verified} tone="blue" /></div>
    <div className="work-orders-layout"><section className="work-order-list"><SectionTitle title="My Work Orders" note="Select a work order to view repair details" />{orders.map(item => <button key={item.id} className={`work-order-select ${active.id === item.id ? 'active' : ''}`} onClick={() => { setSelectedId(item.id); setNotes(item.repairNotes || ''); setLeakageStopped(Boolean(item.leakageStopped)); setPipeChecked(Boolean(item.pipeChecked)); setCompletionError('') }}><div><ReportId issue={item.issue} /><strong>{item.issue?.title || 'Water repair'}</strong><small>{item.issue?.category || 'Water issue'} · {item.issue?.address || 'Location unavailable'}</small><small>Assigned <ReportDate date={item.assignedAt} /></small></div><StatusPill value={item.status} /></button>)}{!orders.length && <EmptyState icon={Wrench} title="No assigned work orders" detail="Assignments from the coordinator will appear here." />}</section>
      <article className="work-detail surface-card"><header className="work-detail-header"><div><span className="work-order-id">WO-{String(active.id).padStart(4,'0')} · <ReportId issue={active.issue} /></span><h2>{active.issue?.title || 'Water repair'} — {active.issue?.address || 'Municipal service area'}</h2></div><div><PriorityPill value={active.issue?.priorityLevel} /><StatusPill value={active.status} /></div></header>
        {active.deadlineAt && <div className="sla-banner"><strong>{active.slaStatus?.replaceAll('_',' ') || 'SLA'}</strong><span>Deadline: {new Date(active.deadlineAt).toLocaleString()} · {active.slaDurationHours ? `${active.slaDurationHours}-hour target` : 'SLA target unavailable'}</span></div>}
        <div className="work-detail-grid"><div className="work-left"><section className="work-info"><strong>Incident Description</strong><p>{active.issue?.description || 'No additional incident description.'}</p></section><section className="work-info"><strong>Reporter & Location Details</strong><p>{active.issue?.address || 'Address not provided'}</p><small><MapPin size={13} /> {active.issue?.latitude ?? '—'}, {active.issue?.longitude ?? '—'}</small></section><section className="work-map"><strong>Site Map Location</strong>{position ? <MapPicker position={position} currentLocation={repairGps} currentLocationAccuracy={repairGps?.accuracy} height={225} zoom={14} /> : <div className="map-missing">No coordinates are available for this incident.</div>}</section><section className="work-evidence citizen-evidence"><strong>Citizen Submitted Photograph</strong>{mediaError ? <p className="inline-error">{mediaError} <button className="row-link" type="button" onClick={retryMedia}>Retry</button></p> : currentMedia.filter(image => image.evidenceType === 'REPORT').length ? currentMedia.filter(image => image.evidenceType === 'REPORT').map(image => <ImagePreview key={image.id} mediaId={image.id} alt="Citizen issue report" />) : <p>{mediaOrderId === activeOrderId ? 'No report photo supplied.' : 'Loading report photographs…'}</p>}</section></div>
          <div className="work-right"><div className="repair-progress"><SectionTitle title="Repair Status" note="Repair workflow from the backend" /><div className="progress-steps">{['ASSIGNED','IN_PROGRESS','PENDING_VERIFICATION','VERIFIED'].map((status,index) => <span key={status} className={['ASSIGNED','IN_PROGRESS','PENDING_VERIFICATION','VERIFIED'].indexOf(active.status) >= index ? 'step-done' : ''}>{status.replaceAll('_',' ')}</span>)}</div></div>
            {active.status === 'ASSIGNED' || active.status === 'VERIFICATION_FAILED' ? <section className="accept-card"><div><strong>{active.status === 'ASSIGNED' ? 'New Work Order Assigned' : 'Repair Follow-up Required'}</strong><p>{active.status === 'ASSIGNED' ? 'Start this assignment to begin documenting the repair.' : 'Start the follow-up attempt to upload new repair evidence.'}</p></div><Button onClick={begin} disabled={busy}><Wrench size={14} /> Start Repair</Button></section> : null}
            {started && <form className="repair-form" onSubmit={saveCompletion}>
              <section className="evidence-section" id="repair-evidence"><SectionTitle title="Repair Evidence — Before & After Photos" note={`Work order WO-${String(active.id).padStart(4,'0')}`} />
                <EvidenceUpload title="A. Before Repair Photo(s)" hint="Document the issue before repair" evidenceType="BEFORE_REPAIR" images={currentMedia.filter(image => image.evidenceType === 'BEFORE_REPAIR')} onUpload={upload} disabled={busy} progress={uploadStatus?.evidenceType === 'BEFORE_REPAIR' ? uploadStatus : null} />
                <EvidenceUpload title="B. After Repair Photo(s)" hint="Upload a new photo after the repair" evidenceType="AFTER_REPAIR" images={currentMedia.filter(image => image.evidenceType === 'AFTER_REPAIR')} onUpload={upload} disabled={busy} progress={uploadStatus?.evidenceType === 'AFTER_REPAIR' ? uploadStatus : null} />
              </section>
              <section className="repair-documentation"><SectionTitle title="Repair Documentation & Progress" note="Capture your actual field position before requesting coordinator verification." /><label className="field-label">Repair notes<textarea required className="field-control" value={notes} onChange={event => setNotes(event.target.value)} placeholder="Describe the repair performed and outcome" /></label><div className="checklist"><label><input type="checkbox" checked={leakageStopped} onChange={event => setLeakageStopped(event.target.checked)} /> Leakage stopped</label><label><input type="checkbox" checked={pipeChecked} onChange={event => setPipeChecked(event.target.checked)} /> Pipe checked</label></div><div className="gps-capture" id="gps-verification"><SectionTitle title="GPS Verification" note="The backend applies its configured distance rules when completion is submitted." /><p>Reported location: {active.issue?.latitude ?? '—'}, {active.issue?.longitude ?? '—'}</p><Button type="button" variant="outline" onClick={captureRepairLocation} disabled={gpsCaptureBusy || busy}><LocateFixed size={14} />{gpsCaptureBusy ? 'Capturing GPS…' : 'Capture Current GPS'}</Button>{repairGps && <p>Technician location: {repairGps.latitude.toFixed(6)}, {repairGps.longitude.toFixed(6)} · accuracy about {Math.round(repairGps.accuracy)} m · {new Date(repairGps.timestamp).toLocaleTimeString()}.</p>}{active.repairDistance != null && <p>Backend-verified distance: {Math.round(active.repairDistance)} m · {active.locationVerified ? 'GPS verified' : 'GPS verification failed'}.</p>}{gps.error && <p className="form-error">{gps.error}</p>}</div>{completionError && <p className="form-error">{completionError}</p>}<Button type="submit" disabled={busy || completed || !repairGps}>{busy ? 'Submitting evidence…' : completed ? 'Submitted for Coordinator Verification' : 'Submit Evidence & Request Verification'} <ArrowRight size={14} /></Button></section>
              <section className="resolution-checklist" id="repair-checklist"><SectionTitle title="Resolution Verification Checklist" note="Required before repair completion can be submitted" /><div className="check-grid"><span className={uploads ? 'check-ready' : ''}><CheckCircle2 size={14} />Before-repair photo ({uploads})</span><span className={afterUploads ? 'check-ready' : ''}><CheckCircle2 size={14} />After-repair photo ({afterUploads})</span><span className={notes.trim() ? 'check-ready' : ''}><CheckCircle2 size={14} />Repair notes entered</span><span className={leakageStopped && pipeChecked ? 'check-ready' : ''}><CheckCircle2 size={14} />Repair checklist completed</span></div></section>
            </form>}
            {!started && <div className="repair-locked-sections">
              <section id="repair-evidence"><SectionTitle title="Repair Evidence" note={completed ? 'Evidence is available in the submitted work order.' : 'Start the repair to upload before and after photographs.'} />{completed ? <p>Repair evidence has been submitted for coordinator review.</p> : <p>Use the Start Repair action above to unlock evidence uploads.</p>}</section>
              <section id="gps-verification"><SectionTitle title="GPS Verification" note={completed ? 'The backend verification result is shown below.' : 'Capture your actual GPS position after starting the repair.'} />{completed ? <p>Backend GPS check: {active.locationVerified ? 'verified' : 'not verified'}{active.repairDistance != null ? ` · ${Math.round(active.repairDistance)} m from the reported location` : ''}.</p> : <p>GPS capture becomes available after starting the repair.</p>}</section>
              <section id="repair-checklist"><SectionTitle title="Repair Checklist" note="Required completion checks" /><p>{completed ? 'Checklist submitted with the repair.' : 'Checklist fields unlock after starting the repair.'}</p></section>
            </div>}
            {completed && <section className="submitted-work"><CheckCircle2 size={20} /><div><strong>Repair submitted</strong><p>Waiting for coordinator verification. Backend GPS check: {active.locationVerified ? 'verified' : 'pending'}{active.repairDistance != null ? ` · ${Math.round(active.repairDistance)} m from incident` : ''}.</p>{active.repairLatitude != null && active.repairLongitude != null && <small>Captured repair GPS: {Number(active.repairLatitude).toFixed(6)}, {Number(active.repairLongitude).toFixed(6)}.</small>}</div></section>}
          </div>
        </div>
      </article>
    </div>
  </div>
}

function EvidenceUpload({ title, hint, evidenceType, images, onUpload, disabled, progress }) {
  const [selectedFiles, setSelectedFiles] = useState([])
  const chooseFile = event => {
    const files = Array.from(event.target.files || [])
    event.target.value = ''
    if (files.some(file => !['image/jpeg', 'image/png'].includes(file.type))) {
      toast.error('Choose JPG or PNG photographs.')
      return
    }
    if (files.some(file => file.size > 10 * 1024 * 1024)) {
      toast.error('Each photo must be 10 MB or smaller.')
      return
    }
    setSelectedFiles(current => [...current, ...files])
  }
  const uploadSelected = async () => {
    const uploaded = await onUpload(evidenceType, selectedFiles)
    if (uploaded) setSelectedFiles([])
  }
  const titlePrefix = evidenceType === 'BEFORE_REPAIR' ? 'before' : 'after'
  return <div className="evidence-upload">
    <div className="evidence-upload-head"><div><strong>{title}</strong><small>{hint}</small></div><span className={images.length ? 'evidence-count uploaded' : 'evidence-count'}>{images.length} uploaded</span></div>
    <label className={`upload-action ${disabled ? 'disabled' : ''}`}><Upload size={15} /><span>Select or capture {titlePrefix} photos</span><input type="file" multiple accept="image/jpeg,image/png" capture="environment" disabled={disabled} onChange={chooseFile} /></label>
    {selectedFiles.map((file, index) => <LocalPhotoPreview key={`${file.name}-${file.lastModified}-${index}`} file={file} onRemove={() => setSelectedFiles(current => current.filter((_, fileIndex) => fileIndex !== index))} />)}
    {selectedFiles.length > 0 && <Button type="button" onClick={uploadSelected} disabled={disabled}><Upload size={14} /> Upload {selectedFiles.length} selected photo{selectedFiles.length === 1 ? '' : 's'}</Button>}
    {progress && <div className="upload-progress-wrap"><progress className="upload-progress" value={progress.percent} max="100" /><small>{progress.percent}% · {progress.uploaded} of {progress.total} photos stored</small></div>}
    {images.length ? <div className="evidence-grid">{images.map(image => <figure key={image.id}><ImagePreview mediaId={image.id} alt={title} /><figcaption>{image.fileName || title}</figcaption></figure>)}</div> : !selectedFiles.length && <div className="empty-photo"><Upload size={17} /><span>No {titlePrefix}-repair photos uploaded yet.</span></div>}
  </div>
}

function TechnicianEmpty({ data }) {
  return <div className="dashboard-page"><PageHeader title="Field Technician Workspace" subtitle="Your repair assignments and completion evidence" /><div className="metric-grid metric-grid-five"><StatCard label="Total Work Orders" value={data?.totalAssignments} tone="blue" /><StatCard label="Awaiting Start" value={data?.assigned} tone="orange" /><StatCard label="In Progress" value={data?.inProgress} tone="cyan" /><StatCard label="Pending Verification" value={data?.pendingVerification} tone="green" /><StatCard label="Verified Repairs" value={data?.verified} tone="blue" /></div><section className="surface-card"><EmptyState icon={Wrench} title="No work orders assigned" detail="Your coordinator will send new assignments to this workspace." /></section></div>
}

function TechnicianHome() {
  const { data, loading, error } = useLiveApi('/dashboard/technician', 10000)
  if (loading && !data) return <Loading label="Loading technician dashboard…" />
  if (error && !data) return <LoadError message={getError(error, 'Could not load your technician dashboard.')} />
  const orders = data?.workOrders || []
  return <div className="dashboard-page">
    <PageHeader eyebrow="FIELD OPERATIONS" title="Technician Dashboard" subtitle="Your assigned repairs and current service progress" action={<NavLink className="button button-primary" to="/technician/orders"><Wrench size={16} /> Open work orders</NavLink>} />
    <div className="metric-grid metric-grid-five">
      <StatCard label="Assigned" value={data?.assigned} tone="blue" icon={ClipboardCheck} />
      <StatCard label="In Progress" value={data?.inProgress} tone="cyan" icon={Activity} />
      <StatCard label="Awaiting Verification" value={data?.pendingVerification} tone="orange" icon={ShieldCheck} />
      <StatCard label="Verified Repairs" value={data?.verified} tone="green" icon={CheckCircle2} />
      <StatCard label="Total Work Orders" value={data?.totalAssignments} tone="blue" icon={Wrench} />
    </div>
    <section className="surface-card home-orders-card">
      <SectionTitle title="Current Work Orders" note="Live assignments from your technician account" action={<NavLink to="/technician/orders">View all <ArrowRight size={14} /></NavLink>} />
      {orders.length ? <div className="home-order-list">{orders.slice(0, 5).map(order => <article className="home-order-row" key={order.id}><div className="home-order-icon"><Wrench size={17} /></div><div className="home-order-copy"><span>WO-{String(order.id).padStart(4, '0')} · <ReportId issue={order.issue} /></span><strong>{order.issue?.title || 'Water repair'}</strong><small>{order.issue?.address || 'Location unavailable'}</small></div><PriorityPill value={order.issue?.priorityLevel} /><StatusPill value={order.status} /><NavLink className="button button-outline" to="/technician/orders">Open</NavLink></article>)}</div> : <EmptyState icon={Wrench} title="No work orders assigned" detail="New assignments from your coordinator will appear here." />}
    </section>
    <section className="technician-shortcuts">
      <NavLink to="/technician/history"><CheckCircle2 size={18} /><span><strong>Work History</strong><small>Review your submitted repairs</small></span><ArrowRight size={15} /></NavLink>
      <NavLink to="/technician/profile"><UserRound size={18} /><span><strong>My Profile</strong><small>View your signed-in account details</small></span><ArrowRight size={15} /></NavLink>
    </section>
  </div>
}

function TechnicianHistory() {
  const { data, loading, error } = useLiveApi('/dashboard/technician', 10000)
  const [selectedOrder, setSelectedOrder] = useState(null)
  const [media, setMedia] = useState([])
  const [mediaIssueId, setMediaIssueId] = useState(null)
  const [mediaError, setMediaError] = useState('')
  useEffect(() => {
    if (!selectedOrder?.issue?.id) return
    fetchIssueMedia(selectedOrder.issue.id)
      .then(images => {
        setMedia(repairEvidenceImages(images))
        setMediaIssueId(selectedOrder.issue.id)
      })
      .catch(error => setMediaError(getError(error, 'Could not load repair evidence.')))
  }, [selectedOrder])
  if (loading && !data) return <Loading label="Loading work history…" />
  if (error && !data) return <LoadError message={getError(error, 'Could not load work history.')} />
  const history = (data?.workOrders || []).filter(order =>
    !['ASSIGNED', 'IN_PROGRESS'].includes(String(order.status).toUpperCase()))
  const selectedMedia = mediaIssueId === selectedOrder?.issue?.id ? media : []
  return <div className="dashboard-page">
    <PageHeader title="Work History" subtitle="Repairs submitted for review and completed work orders" />
    <section className="surface-card">
      <SectionTitle title="Previous Work Orders" note={`${history.length} records returned by your technician dashboard`} />
      {history.length ? <div className="table-scroll"><table className="data-table"><thead><tr><th>Work Order</th><th>Issue</th><th>Location</th><th>Assigned</th><th>Repair date</th><th>Status</th><th>GPS verification</th><th>Coordinator feedback</th><th>Evidence</th></tr></thead><tbody>{history.map(order => <tr key={order.id}><td>WO-{String(order.id).padStart(4, '0')}</td><td>{order.issue?.title || 'Water repair'}</td><td>{order.issue?.address || '—'}</td><td><ReportDate date={order.assignedAt} /></td><td><ReportDate date={order.verifiedAt || order.completedAt} /></td><td><StatusPill value={order.status} /></td><td>{order.locationVerified ? 'Verified' : 'Not verified'}</td><td>{order.verificationComments || '—'}</td><td><button className="row-link" onClick={() => { setMediaError(''); setSelectedOrder(order) }}>View details</button></td></tr>)}</tbody></table></div> : <EmptyState icon={CheckCircle2} title="No work history yet" detail="Submitted and verified repairs will appear here when returned by the backend." />}
    </section>
    {selectedOrder && <Modal title={`WO-${String(selectedOrder.id).padStart(4, '0')} · Repair evidence`} subtitle={selectedOrder.issue?.title || 'Water repair'} onClose={() => setSelectedOrder(null)} wide>
      <div className="detail-fields"><p><span>Assigned</span><strong><ReportDate date={selectedOrder.assignedAt} /></strong></p><p><span>Repair completed</span><strong><ReportDate date={selectedOrder.completedAt} /></strong></p><p><span>Verified</span><strong><ReportDate date={selectedOrder.verifiedAt} /></strong></p><p><span>Repair notes</span><strong>{selectedOrder.repairNotes || 'No repair notes supplied.'}</strong></p><p><span>Coordinator feedback</span><strong>{selectedOrder.verificationComments || 'No coordinator comments.'}</strong></p></div>
      {mediaError ? <p className="form-error">{mediaError}</p> : selectedMedia.length ? <div className="evidence-grid">{selectedMedia.map(image => <figure key={image.id}><ImagePreview mediaId={image.id} alt={`${image.evidenceType || 'Repair'} evidence`} /><figcaption>{image.evidenceType?.replaceAll('_', ' ') || 'Repair photo'}</figcaption></figure>)}</div> : <p>{selectedOrder.issue?.id && mediaIssueId !== selectedOrder.issue.id ? 'Loading repair evidence…' : 'No repair evidence is attached.'}</p>}
    </Modal>}
  </div>
}

function TechnicianProfile() {
  const user = authData()
  const { data: profile, loading, error, refresh } = useLiveApi('/profiles/me', 30000)
  const [address, setAddress] = useState('')
  const [phoneNumber, setPhoneNumber] = useState('')
  const [availability, setAvailability] = useState('UNAVAILABLE')
  const [capacity, setCapacity] = useState('')
  const [saving, setSaving] = useState(false)
  useEffect(() => {
    if (!profile) return
    setAddress(profile.address || '')
    setPhoneNumber(profile.phoneNumber || '')
    setAvailability(profile.availabilityStatus || 'UNAVAILABLE')
    setCapacity(profile.maxActiveAssignments ?? '')
  }, [profile])
  const save = async event => {
    event.preventDefault()
    setSaving(true)
    try {
      await api.put('/profiles/me', { phoneNumber, alternatePhoneNumber: profile?.alternatePhoneNumber || null, address })
      await api.put('/profiles/technicians/me/dispatch', {
        availabilityStatus: availability,
        maxActiveAssignments: capacity === '' ? null : Number(capacity),
        locationConsent: Boolean(profile?.locationConsent),
        currentLatitude: profile?.locationConsent ? profile.currentLatitude : null,
        currentLongitude: profile?.locationConsent ? profile.currentLongitude : null,
        gpsAccuracyMeters: profile?.locationConsent ? profile.gpsAccuracyMeters : null
      })
      await refresh(true)
      toast.success('Technician profile updated')
    } catch (requestError) {
      toast.error(getError(requestError, 'Could not save technician profile'))
    } finally {
      setSaving(false)
    }
  }
  return <div className="dashboard-page">
    <PageHeader title="My Profile" subtitle="Account details for your signed-in AquaNova technician" />
    <section className="surface-card profile-card">
      <div className="profile-avatar">{user?.name?.slice(0, 1) || 'A'}</div>
      <div className="profile-details"><span className="page-eyebrow">FIELD TECHNICIAN</span><h2>{user?.name || 'AquaNova user'}</h2><p>{user?.email || 'Email unavailable'}</p>
        {loading && !profile ? <p className="profile-note">Loading profile…</p> : error && !profile ? <p className="profile-note">{getError(error, 'Could not load technician profile.')}</p> :
          <form className="form-stack" onSubmit={save}>
            <dl><div><dt>Account role</dt><dd>{profile?.role || 'TECHNICIAN'}</dd></div><div><dt>Account ID</dt><dd>{profile?.userId ?? '—'}</dd></div><div><dt>Department</dt><dd>{profile?.department || 'Not configured'}</dd></div><div><dt>Experience</dt><dd>{profile?.experienceYears == null ? 'Not configured' : `${profile.experienceYears} years`}</dd></div><div><dt>Skills</dt><dd>{profile?.skills || 'Not configured'}</dd></div><div><dt>Service area</dt><dd>{profile?.serviceArea || 'Not configured'}</dd></div></dl>
            <label>Phone number<input value={phoneNumber} onChange={event => setPhoneNumber(event.target.value)} /></label>
            <label>Address<textarea value={address} onChange={event => setAddress(event.target.value)} /></label>
            <label>Availability<select value={availability} onChange={event => setAvailability(event.target.value)}><option value="UNAVAILABLE">Unavailable</option><option value="AVAILABLE">Available</option></select></label>
            <label>Maximum active assignments<input type="number" min="1" value={capacity} onChange={event => setCapacity(event.target.value)} /></label>
            <Button type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save technician profile'}</Button>
          </form>}
      </div>
    </section>
  </div>
}

function TechnicianRoutes() {
  return <Routes><Route index element={<TechnicianHome />} /><Route path="orders" element={<TechnicianOverview />} /><Route path="history" element={<TechnicianHistory />} /><Route path="notifications" element={<NotificationHistory />} /><Route path="profile" element={<TechnicianProfile />} /><Route path="*" element={<Navigate to="/technician" replace />} /></Routes>
}

function RoleRoute({ role }) {
  return <Protected role={role}><AppShell role={role} /></Protected>
}

export default function App() {
  return <BrowserRouter><Toaster position="top-right" toastOptions={{ duration: 3500 }} /><PageErrorBoundary><Suspense fallback={<Loading label="Loading AquaNova…" />}><Routes>
    <Route path="/" element={<PublicLanding />} />
    <Route path="/portal" element={<AccessPortal />} />
    <Route path="/login" element={<AuthPage />} />
    <Route path="/register" element={<AuthPage register />} />
    <Route path="/coordinator/*" element={<RoleRoute role="COORDINATOR" />} />
    <Route path="/technician/*" element={<RoleRoute role="TECHNICIAN" />} />
    <Route path="/citizen/*" element={<RoleRoute role="REPORTER" />} />
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes></Suspense></PageErrorBoundary></BrowserRouter>
}
