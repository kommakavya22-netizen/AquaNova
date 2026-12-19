
import React, { useMemo, useState } from 'react';
import { Link, Route, Routes, useNavigate, useParams } from 'react-router-dom';
import {
  CheckCircle2,
  Clock,
  FilePlus2,
  FileText,
  LayoutDashboard,
  LocateFixed,
  MapPin,
  Navigation,
  RefreshCw,
  Search,
  Star,
  Upload,
  Wrench,
} from 'lucide-react';
import { useAquaNova } from '../../context/AquaNovaContext';
import {
  AffectedFacility,
  CATEGORY_LABELS,
  FACILITY_LABELS,
  IssueCategory,
  IssueStatus,
  MUNICIPAL_AREAS,
  ReportedSeverity,
  STATUS_LABELS,
  WaterIssue,
} from '../../types/aquanova';
import { DashboardLayout, NavItem } from '../../components/common/DashboardLayout';
import { PriorityBadge, StatusBadge } from '../../components/common/StatusDisplay';
import { ReportTimeline } from '../../components/common/ReportTimeline';
import { LocationPickerMap } from '../../components/maps/LocationPickerMap';
import { NearbyIssuesMap } from '../../components/maps/NearbyIssuesMap';
import { waterIssueService } from '../../services/waterIssueService';
import { parseApiError, resolveMediaUrl } from '../../services/apiClient';

const AREA_COORDS: Record<string, { lat: number; lng: number }> = {
  // Approximate demo locations around Vijayawada, Andhra Pradesh.
  'Harbor District': { lat: 16.5062, lng: 80.6480 },
  'Northgate Ward': { lat: 16.5150, lng: 80.6350 },
  'Central Civic Plaza': { lat: 16.5080, lng: 80.6350 },
  'Eastside Industrial': { lat: 16.5200, lng: 80.6650 },
  'Riverside Commons': { lat: 16.4950, lng: 80.6150 },
  'Westbrook Heights': { lat: 16.4900, lng: 80.6400 },
};

const CITIZEN_NAV: NavItem[] = [
  { label: 'Overview', to: '/citizen', icon: <LayoutDashboard className="w-4 h-4" /> },
  { label: 'Report New Issue', to: '/citizen/report', icon: <FilePlus2 className="w-4 h-4" /> },
  { label: 'My Reports', to: '/citizen/reports', icon: <FileText className="w-4 h-4" /> },
  { label: 'Track My Report', to: '/citizen/track', icon: <Navigation className="w-4 h-4" /> },
];

const CitizenOverview: React.FC = () => {
  const { currentUser, reports, notifications, markNotificationRead } = useAquaNova();
  const navigate = useNavigate();

  const myReports = useMemo(
    () => reports.filter((r) => r.reporterId === currentUser?.id),
    [reports, currentUser]
  );

  const metrics = useMemo(() => {
    const total = myReports.length;
    const submitted = myReports.filter(
      (r) => r.status === 'SUBMITTED' || r.status === 'UNDER_REVIEW'
    ).length;
    const inProgress = myReports.filter((r) =>
      ['ASSIGNED', 'ACCEPTED', 'INSPECTING', 'IN_PROGRESS'].includes(r.status)
    ).length;
    const resolved = myReports.filter((r) => r.status === 'RESOLVED').length;
    return { total, submitted, inProgress, resolved };
  }, [myReports]);

  const myNotifs = useMemo(
    () =>
      notifications.filter(
        (n) => n.targetRole === 'CITIZEN' && (!n.targetUserId || n.targetUserId === currentUser?.id)
      ),
    [notifications, currentUser]
  );

  return (
    <div className="space-y-6">
      {/* Overview Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: 'Total Reports',
            value: metrics.total,
            icon: <FileText className="w-4 h-4 text-[#00B4D8]" />,
            accent: 'text-[#071B2B]',
          },
          {
            label: 'Submitted Reports',
            value: metrics.submitted,
            icon: <Clock className="w-4 h-4 text-[#F59E0B]" />,
            accent: 'text-[#071B2B]',
          },
          {
            label: 'In Progress',
            value: metrics.inProgress,
            icon: <Wrench className="w-4 h-4 text-[#00D6B5]" />,
            accent: 'text-[#071B2B]',
          },
          {
            label: 'Resolved Reports',
            value: metrics.resolved,
            icon: <CheckCircle2 className="w-4 h-4 text-[#2563EB]" />,
            accent: 'text-[#2563EB]',
          },
        ].map((card) => (
          <button
            key={card.label}
            type="button"
            onClick={() => navigate('/citizen/reports')}
            className="text-left bg-white border border-[#DCE6EE] rounded-xl p-5 hover:border-[#00B4D8] transition-colors"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">{card.label}</span>
              {card.icon}
            </div>
            <p className={`font-mono text-2xl font-bold mt-2 tabular-nums ${card.accent}`}>
              {card.value}
            </p>
          </button>
        ))}
      </div>

      {/* Main Grid: My Recent Reports + Notifications */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-[#DCE6EE] rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-base font-bold text-[#071B2B]">
              My Recent Reports
            </h2>
            <Link
              to="/citizen/reports"
              className="text-xs font-semibold text-[#00B4D8] hover:underline"
            >
              View All
            </Link>
          </div>

          {myReports.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-sm font-semibold text-[#071B2B]">No reports submitted yet</p>
              <p className="text-xs text-slate-500 mt-1">
                Help protect municipal water supplies by logging your first report.
              </p>
              <Link
                to="/citizen/report"
                className="inline-flex items-center gap-1.5 mt-4 px-4 py-2 rounded-lg bg-[#071B2B] text-white text-xs font-semibold"
              >
                <FilePlus2 className="w-3.5 h-3.5" />
                <span>Report New Issue</span>
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-[#EFF4F8]">
              {myReports.slice(0, 4).map((r) => (
                <div
                  key={r.id}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <span className="font-mono font-semibold text-[#071B2B]">{r.id}</span>
                      <span aria-hidden="true">·</span>
                      <span>{CATEGORY_LABELS[r.category]}</span>
                      <span aria-hidden="true">·</span>
                      <span>{new Date(r.submittedAt).toLocaleDateString()}</span>
                    </div>
                    <p className="text-sm font-medium text-[#071B2B] truncate mt-0.5">
                      {r.address}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <StatusBadge status={r.status} />
                    <button
                      type="button"
                      onClick={() => navigate(`/citizen/track/${r.id}`)}
                      className="px-3 py-1.5 rounded-lg border border-[#DCE6EE] text-xs font-semibold text-[#071B2B] hover:bg-[#F4F8FB]"
                    >
                      Track
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Report Status Overview + Notifications */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white border border-[#DCE6EE] rounded-xl p-5">
            <h2 className="font-display text-base font-bold text-[#071B2B] mb-3">
              Report Status Overview
            </h2>
            <div className="space-y-2.5 text-xs">
              {(['SUBMITTED', 'UNDER_REVIEW', 'ASSIGNED', 'IN_PROGRESS', 'RESOLVED'] as IssueStatus[]).map(
                (st) => {
                  const count = myReports.filter((r) => r.status === st).length;
                  const pct = myReports.length ? Math.round((count / myReports.length) * 100) : 0;
                  return (
                    <div key={st}>
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-medium text-[#152D3C]">{STATUS_LABELS[st]}</span>
                        <span className="font-mono text-slate-500 tabular-nums">
                          {count} ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-[#EFF4F8] overflow-hidden">
                        <div
                          className="h-full bg-[#00B4D8] rounded-full transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                }
              )}
            </div>
          </div>

          <div className="bg-white border border-[#DCE6EE] rounded-xl p-5">
            <h2 className="font-display text-base font-bold text-[#071B2B] mb-3">
              Recent Notifications
            </h2>
            <div className="space-y-2.5 max-h-48 overflow-y-auto">
              {myNotifs.length === 0 ? (
                <p className="text-xs text-slate-500">No updates yet.</p>
              ) : (
                myNotifs.slice(0, 4).map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => {
                      markNotificationRead(n.id);
                      if (n.reportId) navigate(`/citizen/track/${n.reportId}`);
                    }}
                    className={`w-full text-left p-3 rounded-lg border transition-colors ${
                      n.read
                        ? 'bg-[#F4F8FB] border-[#E4EDF4]'
                        : 'bg-[#00B4D8]/8 border-[#00B4D8]/40'
                    }`}
                  >
                    <p className="text-xs font-semibold text-[#071B2B]">{n.title}</p>
                    <p className="text-xs text-[#152D3C]/75 mt-0.5">{n.message}</p>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Nearby Water Issues Map */}
      <div className="bg-white border border-[#DCE6EE] rounded-xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="font-display text-base font-bold text-[#071B2B]">
              Nearby Community Water Issues Map
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Check if an issue near you has already been reported before submitting a duplicate.
            </p>
          </div>
          <Link
            to="/citizen/report"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#00B4D8] text-[#071B2B] text-xs font-semibold hover:bg-[#00D6B5] transition-colors"
          >
            <FilePlus2 className="w-3.5 h-3.5" />
            <span>Report New Issue</span>
          </Link>
        </div>
        <NearbyIssuesMap
          reports={reports}
          heightClass="h-80"
          onSelectReport={(r) => {
            if (r.reporterId === currentUser?.id) {
              navigate(`/citizen/track/${r.id}`);
            }
          }}
        />
      </div>
    </div>
  );
};

const ReportNewIssuePage: React.FC = () => {
  const { submitReport } = useAquaNova();
  const navigate = useNavigate();

  const today = new Date().toISOString().slice(0, 10);
  const nowTime = new Date().toTimeString().slice(0, 5);

  const [category, setCategory] = useState<IssueCategory | ''>('');
  const [description, setDescription] = useState('');
  const [area, setArea] = useState<string>(MUNICIPAL_AREAS[0]);
  const [address, setAddress] = useState('');
  const [latitude, setLatitude] = useState(16.5062);
  const [longitude, setLongitude] = useState(80.6480);
  const [locationPicked, setLocationPicked] = useState(false);
  const [affectedFacility, setAffectedFacility] = useState<AffectedFacility>('NONE');
  const [reportedSeverity, setReportedSeverity] = useState<ReportedSeverity>('MODERATE');
  const [observedDate, setObservedDate] = useState(today);
  const [observedTime, setObservedTime] = useState(nowTime);
  const [photoUrl, setPhotoUrl] = useState<string | undefined>(undefined);
  const [photoName, setPhotoName] = useState<string>('');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submittedReport, setSubmittedReport] = useState<WaterIssue | null>(null);

  const handleAreaChange = (newArea: string) => {
    setArea(newArea);
    const center = AREA_COORDS[newArea];
    if (center) {
      setLatitude(center.lat);
      setLongitude(center.lng);
      setLocationPicked(true);
    }
  };

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      alert('Geolocation is not supported by your browser.');
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;

        setLatitude(lat);
        setLongitude(lng);
        setLocationPicked(true);

        setErrors((prev) => {
          const next = { ...prev };
          delete next.location;
          return next;
        });
      },
      (error) => {
        console.error('Unable to get current location:', error);
        alert('Unable to access your location. Please allow location permission and try again.');
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      }
    );
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const validTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!validTypes.includes(file.type)) {
      setErrors((prev) => ({
        ...prev,
        photo: 'Unsupported file type. Upload a JPG, PNG, or WebP photograph.',
      }));
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setErrors((prev) => ({
        ...prev,
        photo: 'File size exceeds 5 MB limit. Please upload a smaller image.',
      }));
      return;
    }

    setUploadingPhoto(true);
    try {
      const uploaded = await waterIssueService.uploadImage(file);
      setPhotoUrl(uploaded.url);
      setPhotoName(file.name);
      setErrors((prev) => {
        const next = { ...prev };
        delete next.photo;
        return next;
      });
    } catch (err) {
      setErrors((prev) => ({
        ...prev,
        photo: parseApiError(err, 'Could not upload photograph. Please try again.'),
      }));
    } finally {
      setUploadingPhoto(false);
      e.target.value = '';
    }
  };

  const validate = () => {
    const next: Record<string, string> = {};
    if (!category) next.category = 'Please select an issue category.';
    if (description.trim().length < 12) {
      next.description = 'Provide a clear description (at least 12 characters).';
    }
    if (!address.trim()) next.address = 'Street address or landmark location is mandatory.';
    if (
      !locationPicked ||
      Number.isNaN(latitude) ||
      Number.isNaN(longitude) ||
      latitude < -90 ||
      latitude > 90 ||
      longitude < -180 ||
      longitude > 180
    ) {
      next.location = 'Please click or drag the map pin to confirm exact coordinates.';
    }
    if (!observedDate) next.observedDate = 'Observed date is required.';
    if (!observedTime) next.observedTime = 'Observed time is required.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || uploadingPhoto) return;
    if (!validate() || !category) return;

    setSubmitting(true);
    try {
      const created = await submitReport({
        category,
        description,
        area,
        address,
        latitude,
        longitude,
        affectedFacility,
        reportedSeverity,
        observedDate,
        observedTime,
        photoUrl,
      });
      if (created) {
        setSubmittedReport(created);
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedReport) {
    return (
      <div className="max-w-2xl mx-auto bg-white border border-[#DCE6EE] rounded-2xl p-8 text-center">
        <div className="w-12 h-12 rounded-full bg-[#16A34A]/12 text-[#16A34A] flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-6 h-6" />
        </div>
        <h2 className="font-display text-2xl font-bold text-[#071B2B] mt-4">
          Water Loss Report Submitted
        </h2>
        <p className="text-sm text-[#152D3C]/80 mt-2">
          Your report has been logged with status <strong className="font-semibold">SUBMITTED</strong>{' '}
          and routed to the municipal coordinator queue and live operations map.
        </p>

        <div className="mt-6 bg-[#F4F8FB] border border-[#DCE6EE] rounded-xl p-4 text-left grid grid-cols-2 gap-3 text-xs">
          <div>
            <p className="text-slate-500">Unique Report ID</p>
            <p className="font-mono font-bold text-sm text-[#071B2B] mt-0.5">
              {submittedReport.id}
            </p>
          </div>
          <div>
            <p className="text-slate-500">Suggested Priority</p>
            <div className="mt-1">
              <PriorityBadge priority={submittedReport.suggestedPriority} />
            </div>
          </div>
          <div className="col-span-2">
            <p className="text-slate-500">Location</p>
            <p className="font-medium text-[#071B2B] mt-0.5">
              {submittedReport.address} ({submittedReport.latitude}, {submittedReport.longitude})
            </p>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => navigate(`/citizen/track/${submittedReport.id}`)}
            className="px-4 py-2.5 rounded-lg bg-[#071B2B] text-white text-sm font-semibold hover:bg-[#102C40]"
          >
            Track This Report
          </button>
          <button
            type="button"
            onClick={() => navigate('/citizen/reports')}
            className="px-4 py-2.5 rounded-lg border border-[#DCE6EE] text-sm font-semibold text-[#071B2B] hover:bg-[#F4F8FB]"
          >
            View My Reports
          </button>
          <button
            type="button"
            onClick={() => {
              setSubmittedReport(null);
              setCategory('');
              setDescription('');
              setAddress('');
              setPhotoUrl(undefined);
              setPhotoName('');
            }}
            className="px-4 py-2.5 rounded-lg text-sm font-medium text-[#00B4D8] hover:underline"
          >
            Submit Another
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Form Column */}
      <div className="lg:col-span-7 bg-white border border-[#DCE6EE] rounded-xl p-6 space-y-5">
        <div>
          <h2 className="font-display text-lg font-bold text-[#071B2B]">
            Water Wastage Incident Details
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Fields marked with * are required. Priority is suggested automatically and confirmed by a
            service coordinator.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#071B2B] mb-1.5">
              Issue Category *
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as IssueCategory)}
              className="w-full px-3 py-2.5 rounded-lg border border-[#DCE6EE] text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#00B4D8]"
            >
              <option value="">Select category...</option>
              {(Object.keys(CATEGORY_LABELS) as IssueCategory[]).map((cat) => (
                <option key={cat} value={cat}>
                  {CATEGORY_LABELS[cat]}
                </option>
              ))}
            </select>
            {errors.category && <p className="text-xs text-[#DC2626] mt-1">{errors.category}</p>}
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#071B2B] mb-1.5">
              Estimated Severity (Optional)
            </label>
            <select
              value={reportedSeverity}
              onChange={(e) => setReportedSeverity(e.target.value as ReportedSeverity)}
              className="w-full px-3 py-2.5 rounded-lg border border-[#DCE6EE] text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#00B4D8]"
            >
              <option value="CRITICAL">Critical (Gushing / Flooding)</option>
              <option value="MODERATE">Moderate (Steady Stream)</option>
              <option value="MINOR">Minor (Slow Drip / Seepage)</option>
              <option value="UNSURE">Unsure</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#071B2B] mb-1.5">
            Issue Description *
          </label>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe the leak rate, pavement damage, or public water wastage observed..."
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#DCE6EE] text-sm focus:outline-none focus:ring-2 focus:ring-[#00B4D8]"
          />
          {errors.description && (
            <p className="text-xs text-[#DC2626] mt-1">{errors.description}</p>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#071B2B] mb-1.5">
              Location / Municipal Ward *
            </label>
            <select
              value={area}
              onChange={(e) => handleAreaChange(e.target.value)}
              className="w-full px-3 py-2.5 rounded-lg border border-[#DCE6EE] text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#00B4D8]"
            >
              {MUNICIPAL_AREAS.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#071B2B] mb-1.5">
              Nearby Sensitive Facility
            </label>
            <select
              value={affectedFacility}
              onChange={(e) => setAffectedFacility(e.target.value as AffectedFacility)}
              className="w-full px-3 py-2.5 rounded-lg border border-[#DCE6EE] text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#00B4D8]"
            >
              {(Object.keys(FACILITY_LABELS) as AffectedFacility[]).map((f) => (
                <option key={f} value={f}>
                  {FACILITY_LABELS[f]}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#071B2B] mb-1.5">
            Street Address / Landmark *
          </label>
          <input
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="e.g. 240 Harbor Blvd near North Crosswalk"
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#DCE6EE] text-sm focus:outline-none focus:ring-2 focus:ring-[#00B4D8]"
          />
          {errors.address && <p className="text-xs text-[#DC2626] mt-1">{errors.address}</p>}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#071B2B] mb-1.5">
              Observed Date *
            </label>
            <input
              type="date"
              value={observedDate}
              onChange={(e) => setObservedDate(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#DCE6EE] text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#00B4D8]"
            />
            {errors.observedDate && (
              <p className="text-xs text-[#DC2626] mt-1">{errors.observedDate}</p>
            )}
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#071B2B] mb-1.5">
              Observed Time *
            </label>
            <input
              type="time"
              value={observedTime}
              onChange={(e) => setObservedTime(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#DCE6EE] text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#00B4D8]"
            />
            {errors.observedTime && (
              <p className="text-xs text-[#DC2626] mt-1">{errors.observedTime}</p>
            )}
          </div>
        </div>

        {/* Upload Photograph */}
        <div>
          <label className="block text-xs font-semibold text-[#071B2B] mb-1.5">
            Upload Photograph (JPG, PNG, WebP · Max 5MB)
          </label>
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#DCE6EE] bg-[#F4F8FB] hover:border-[#00B4D8] text-xs font-semibold text-[#071B2B] cursor-pointer transition-colors">
              <Upload className="w-4 h-4 text-[#00B4D8]" />
              <span>
                {uploadingPhoto
                  ? 'Uploading...'
                  : photoUrl
                    ? 'Replace Photograph'
                    : 'Choose Photograph'}
              </span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                disabled={uploadingPhoto}
                onChange={handlePhotoUpload}
                className="sr-only"
              />
            </label>
            {photoName && <span className="text-xs text-slate-600">{photoName}</span>}
            {photoUrl && (
              <button
                type="button"
                onClick={() => {
                  setPhotoUrl(undefined);
                  setPhotoName('');
                }}
                className="text-xs font-medium text-[#DC2626] hover:underline"
              >
                Remove
              </button>
            )}
          </div>
          {errors.photo && <p className="text-xs text-[#DC2626] mt-1">{errors.photo}</p>}
          {photoUrl && (
            <img
              src={resolveMediaUrl(photoUrl)}
              alt="Uploaded leak preview"
              className="mt-3 w-full max-h-56 object-cover rounded-lg border border-[#DCE6EE]"
            />
          )}
        </div>
      </div>

      {/* Right Interactive Map Column */}
      <div className="lg:col-span-5 bg-white border border-[#DCE6EE] rounded-xl p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-bold text-[#071B2B]">
              Interactive Map Location Selector *
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Click map or drag marker to capture exact GPS coordinates.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleUseCurrentLocation}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#00B4D8]/12 text-[#0284C7] text-xs font-semibold hover:bg-[#00B4D8]/20 whitespace-nowrap"
            >
              <LocateFixed className="w-3.5 h-3.5" />
              <span>Use My Location</span>
            </button>
            <button
              type="button"
              onClick={() => setLocationPicked(true)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#00B4D8]/12 text-[#0284C7] text-xs font-semibold hover:bg-[#00B4D8]/20 whitespace-nowrap"
            >
              <MapPin className="w-3.5 h-3.5" />
              <span>Confirm Pin</span>
            </button>
          </div>
        </div>

        <LocationPickerMap
          latitude={latitude}
          longitude={longitude}
          onChange={(lat, lng) => {
            setLatitude(lat);
            setLongitude(lng);
            setLocationPicked(true);
            setErrors((prev) => {
              const next = { ...prev };
              delete next.location;
              return next;
            });
          }}
          heightClass="h-80"
        />

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-[#071B2B] mb-1">Latitude</label>
            <input
              type="number"
              step="0.000001"
              value={latitude}
              onChange={(e) => {
                setLatitude(parseFloat(e.target.value) || 0);
                setLocationPicked(true);
              }}
              className="w-full px-3 py-2 rounded-lg border border-[#DCE6EE] text-xs font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#071B2B] mb-1">Longitude</label>
            <input
              type="number"
              step="0.000001"
              value={longitude}
              onChange={(e) => {
                setLongitude(parseFloat(e.target.value) || 0);
                setLocationPicked(true);
              }}
              className="w-full px-3 py-2 rounded-lg border border-[#DCE6EE] text-xs font-mono"
            />
          </div>
        </div>

        {errors.location && (
          <p className="text-xs font-medium text-[#DC2626] bg-[#DC2626]/8 border border-[#DC2626]/20 rounded-lg px-3 py-2">
            {errors.location}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting || uploadingPhoto}
          className="w-full py-3 px-4 rounded-lg bg-[#071B2B] text-white font-semibold text-sm hover:bg-[#102C40] transition-colors disabled:opacity-60"
        >
          {submitting ? 'Submitting Report...' : 'Submit Water Loss Report'}
        </button>
      </div>
    </form>
  );
};

const MyReportsPage: React.FC = () => {
  const { currentUser, reports } = useAquaNova();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<IssueStatus | 'ALL'>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<IssueCategory | 'ALL'>('ALL');

  const myReports = useMemo(() => {
    return reports
      .filter((r) => r.reporterId === currentUser?.id)
      .filter((r) => (statusFilter === 'ALL' ? true : r.status === statusFilter))
      .filter((r) => (categoryFilter === 'ALL' ? true : r.category === categoryFilter))
      .filter((r) => {
        if (!search.trim()) return true;
        const q = search.toLowerCase();
        return (
          r.id.toLowerCase().includes(q) ||
          r.address.toLowerCase().includes(q) ||
          r.description.toLowerCase().includes(q)
        );
      });
  }, [reports, currentUser, statusFilter, categoryFilter, search]);

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="bg-white border border-[#DCE6EE] rounded-xl p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Report ID, street, or description..."
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-[#DCE6EE] text-sm focus:outline-none focus:ring-2 focus:ring-[#00B4D8]"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as IssueStatus | 'ALL')}
          className="px-3 py-2 rounded-lg border border-[#DCE6EE] text-sm bg-white"
        >
          <option value="ALL">All Statuses</option>
          {(Object.keys(STATUS_LABELS) as IssueStatus[]).map((s) => (
            <option key={s} value={s}>
              {STATUS_LABELS[s]}
            </option>
          ))}
        </select>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value as IssueCategory | 'ALL')}
          className="px-3 py-2 rounded-lg border border-[#DCE6EE] text-sm bg-white"
        >
          <option value="ALL">All Categories</option>
          {(Object.keys(CATEGORY_LABELS) as IssueCategory[]).map((c) => (
            <option key={c} value={c}>
              {CATEGORY_LABELS[c]}
            </option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="bg-white border border-[#DCE6EE] rounded-xl overflow-hidden">
        {myReports.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-semibold text-[#071B2B]">No matching reports found</p>
            <p className="text-xs text-slate-500 mt-1">
              Adjust your search filters or submit a new water loss report.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F4F8FB] border-b border-[#DCE6EE] text-xs font-semibold text-[#152D3C]">
                  <th className="py-3 px-4">Report ID</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Location</th>
                  <th className="py-3 px-4">Submitted</th>
                  <th className="py-3 px-4">Priority</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFF4F8] text-sm">
                {myReports.map((r) => (
                  <tr key={r.id} className="hover:bg-[#F4F8FB]/70">
                    <td className="py-3 px-4 font-mono text-xs font-semibold text-[#071B2B] whitespace-nowrap">
                      {r.id}
                    </td>
                    <td className="py-3 px-4 text-xs font-medium text-[#152D3C]">
                      {CATEGORY_LABELS[r.category]}
                    </td>
                    <td className="py-3 px-4 text-xs text-[#152D3C]/85 max-w-xs truncate">
                      {r.address}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-500 whitespace-nowrap">
                      {new Date(r.submittedAt).toLocaleDateString()}
                    </td>
                    <td className="py-3 px-4">
                      <PriorityBadge
                        priority={r.finalPriority}
                        resolved={r.status === 'RESOLVED'}
                      />
                    </td>
                    <td className="py-3 px-4">
                      <StatusBadge status={r.status} />
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => navigate(`/citizen/track/${r.id}`)}
                        className="px-3 py-1.5 rounded-lg bg-[#071B2B] text-white text-xs font-semibold hover:bg-[#102C40] whitespace-nowrap"
                      >
                        View Details
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

const TrackReportPage: React.FC = () => {
  const { reportId } = useParams<{ reportId?: string }>();
  const { currentUser, reports, workOrders, submitCitizenFeedback, reopenReport } = useAquaNova();
  const navigate = useNavigate();

  const myReports = useMemo(
    () => reports.filter((r) => r.reporterId === currentUser?.id),
    [reports, currentUser]
  );

  const activeReport = useMemo(() => {
    if (reportId) {
      return reports.find((r) => r.id === reportId);
    }
    return myReports[0] || reports[0];
  }, [reportId, reports, myReports]);

  const activeWorkOrder = useMemo(() => {
    if (!activeReport?.workOrderId) return undefined;
    return workOrders.find((w) => w.id === activeReport.workOrderId);
  }, [activeReport, workOrders]);

  const [rating, setRating] = useState(5);
  const [satisfactionStatus, setSatisfactionStatus] = useState<
    'VERY_SATISFIED' | 'SATISFIED' | 'NEUTRAL' | 'UNSATISFIED'
  >('VERY_SATISFIED');
  const [feedbackComment, setFeedbackComment] = useState('');
  const [reopenReason, setReopenReason] = useState('');
  const [showReopenBox, setShowReopenBox] = useState(false);
  const [submittingFeedback, setSubmittingFeedback] = useState(false);
  const [submittingReopen, setSubmittingReopen] = useState(false);

  const handleFeedbackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeReport || !feedbackComment.trim() || submittingFeedback) return;
    setSubmittingFeedback(true);
    try {
      const ok = await submitCitizenFeedback(activeReport.id, {
        rating,
        comment: feedbackComment.trim(),
        satisfactionStatus,
        submittedAt: new Date().toISOString(),
      });
      if (ok) {
        setFeedbackComment('');
      }
    } finally {
      setSubmittingFeedback(false);
    }
  };

  const handleReopenSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeReport || reopenReason.trim().length < 8 || submittingReopen) return;
    setSubmittingReopen(true);
    try {
      const ok = await reopenReport(activeReport.id, reopenReason);
      if (ok) {
        setReopenReason('');
        setShowReopenBox(false);
      }
    } finally {
      setSubmittingReopen(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#DCE6EE] rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <label className="block text-xs font-semibold text-[#071B2B] mb-1">
            Select Report to Track
          </label>
          <select
            value={activeReport?.id || ''}
            onChange={(e) => navigate(`/citizen/track/${e.target.value}`)}
            className="px-3 py-2 rounded-lg border border-[#DCE6EE] text-sm font-mono bg-white min-w-[260px]"
          >
            {myReports.map((r) => (
              <option key={r.id} value={r.id}>
                {r.id} — {CATEGORY_LABELS[r.category]} ({STATUS_LABELS[r.status]})
              </option>
            ))}
          </select>
        </div>

        {activeReport?.status === 'RESOLVED' && (
          <button
            type="button"
            onClick={() => setShowReopenBox((s) => !s)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#DC2626]/40 text-[#DC2626] text-xs font-semibold hover:bg-[#DC2626]/8 transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Issue Persists? Request Reopen</span>
          </button>
        )}
      </div>

      {showReopenBox && activeReport && (
        <form
          onSubmit={handleReopenSubmit}
          className="bg-white border border-[#DC2626]/40 rounded-xl p-5 space-y-3"
        >
          <h3 className="font-display text-base font-bold text-[#071B2B]">
            Request Issue Reopening ({activeReport.id})
          </h3>
          <p className="text-xs text-[#152D3C]/75">
            Preserves the full repair history, increments the reopen counter (currently{' '}
            {activeReport.reopenCount}), and restores this report to active triage on the live
            coordinator map.
          </p>
          <textarea
            rows={2}
            value={reopenReason}
            onChange={(e) => setReopenReason(e.target.value)}
            placeholder="Explain why the water leak has recurred or remains unresolved (min 8 chars)..."
            className="w-full px-3.5 py-2 rounded-lg border border-[#DCE6EE] text-sm focus:outline-none focus:ring-2 focus:ring-[#DC2626]"
          />
          <div className="flex items-center gap-2">
            <button
              type="submit"
              disabled={submittingReopen}
              className="px-4 py-2 rounded-lg bg-[#DC2626] text-white text-xs font-semibold hover:bg-[#B91C1C] disabled:opacity-60"
            >
              {submittingReopen ? 'Submitting...' : 'Confirm Reopen Request'}
            </button>
            <button
              type="button"
              onClick={() => setShowReopenBox(false)}
              className="px-4 py-2 rounded-lg border border-[#DCE6EE] text-xs font-medium"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {activeReport ? (
        <>
          <ReportTimeline
            report={activeReport}
            workOrder={activeWorkOrder}
            viewerRole="CITIZEN"
          />

          {/* Citizen Feedback Section when Resolved */}
          {activeReport.status === 'RESOLVED' && (
            <div className="bg-white border border-[#DCE6EE] rounded-xl p-5">
              <h3 className="font-display text-base font-bold text-[#071B2B] mb-3">
                Citizen Resolution Feedback
              </h3>
              {activeReport.feedback ? (
                <div className="bg-[#F4F8FB] border border-[#DCE6EE] rounded-lg p-4 space-y-2">
                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-0.5 text-[#F59E0B]">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className={`w-4 h-4 ${
                            i < activeReport.feedback!.rating ? 'fill-[#F59E0B]' : 'text-slate-300'
                          }`}
                        />
                      ))}
                    </div>
                    <span className="text-xs font-semibold text-[#071B2B]">
                      {activeReport.feedback.satisfactionStatus.replace('_', ' ')}
                    </span>
                  </div>
                  <p className="text-sm text-[#152D3C]">{activeReport.feedback.comment}</p>
                </div>
              ) : (
                <form onSubmit={handleFeedbackSubmit} className="space-y-4 max-w-xl">
                  <div className="flex flex-wrap items-center gap-6">
                    <div>
                      <label className="block text-xs font-semibold text-[#071B2B] mb-1.5">
                        Service Rating
                      </label>
                      <div className="flex items-center gap-1">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            onClick={() => setRating(star)}
                            className="p-1"
                            aria-label={`Rate ${star} stars`}
                          >
                            <Star
                              className={`w-5 h-5 ${
                                star <= rating ? 'fill-[#F59E0B] text-[#F59E0B]' : 'text-slate-300'
                              }`}
                            />
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#071B2B] mb-1.5">
                        Satisfaction Status
                      </label>
                      <select
                        value={satisfactionStatus}
                        onChange={(e) =>
                          setSatisfactionStatus(
                            e.target.value as
                              | 'VERY_SATISFIED'
                              | 'SATISFIED'
                              | 'NEUTRAL'
                              | 'UNSATISFIED'
                          )
                        }
                        className="px-3 py-2 rounded-lg border border-[#DCE6EE] text-xs bg-white"
                      >
                        <option value="VERY_SATISFIED">Very Satisfied</option>
                        <option value="SATISFIED">Satisfied</option>
                        <option value="NEUTRAL">Neutral</option>
                        <option value="UNSATISFIED">Unsatisfied</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#071B2B] mb-1.5">
                      Feedback Comment
                    </label>
                    <textarea
                      rows={2}
                      value={feedbackComment}
                      onChange={(e) => setFeedbackComment(e.target.value)}
                      placeholder="Share your experience with the repair quality and turnaround..."
                      className="w-full px-3.5 py-2 rounded-lg border border-[#DCE6EE] text-sm"
                      required
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submittingFeedback}
                    className="px-4 py-2 rounded-lg bg-[#00B4D8] text-[#071B2B] text-xs font-semibold hover:bg-[#00D6B5] disabled:opacity-60"
                  >
                    {submittingFeedback ? 'Submitting...' : 'Submit Feedback'}
                  </button>
                </form>
              )}
            </div>
          )}
        </>
      ) : (
        <div className="bg-white border border-[#DCE6EE] rounded-xl p-10 text-center">
          <p className="text-sm font-semibold text-[#071B2B]">No reports available to track.</p>
        </div>
      )}
    </div>
  );
};

export const CitizenDashboard: React.FC = () => {
  return (
    <DashboardLayout
      title="Citizen Water Conservation Portal"
      breadcrumb="AquaNova / Citizen Workspace"
      navItems={CITIZEN_NAV}
      primaryAction={
        <Link
          to="/citizen/report"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#071B2B] text-white text-xs font-semibold hover:bg-[#102C40] whitespace-nowrap shrink-0"
        >
          <FilePlus2 className="w-3.5 h-3.5" />
          <span>Report Issue</span>
        </Link>
      }
    >
      <Routes>
        <Route index element={<CitizenOverview />} />
        <Route path="report" element={<ReportNewIssuePage />} />
        <Route path="reports" element={<MyReportsPage />} />
        <Route path="track" element={<TrackReportPage />} />
        <Route path="track/:reportId" element={<TrackReportPage />} />
      </Routes>
    </DashboardLayout>
  );
};
