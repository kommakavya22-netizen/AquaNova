import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Droplets,
  Globe2,
  Mail,
  MapPin,
  Phone,
  Search,
  ShieldCheck,
  Wrench,
} from 'lucide-react';
import { useAquaNova } from '../context/AquaNovaContext';
import { AquaNovaMark, ResilientImage } from '../components/common/StatusDisplay';
import { ReportTimeline } from '../components/common/ReportTimeline';
import {
  DashboardStatsDTO,
  PublicTrackingDTO,
  waterIssueService,
} from '../services/waterIssueService';
import { parseApiError } from '../services/apiClient';

const HERO_IMG = '/src/assets/images/hero_water_city_1797567519096.jpg';
const SDG_IMG = '/src/assets/images/sdg_clean_water_1797567517518.jpg';

export const LandingPage: React.FC = () => {
  const { currentUser } = useAquaNova();
  const [trackQuery, setTrackQuery] = useState('');
  const [trackedId, setTrackedId] = useState<string | null>(null);
  const [publicStats, setPublicStats] = useState<DashboardStatsDTO | null>(null);
  const [trackedData, setTrackedData] = useState<PublicTrackingDTO | null>(null);
  const [trackingLoading, setTrackingLoading] = useState(false);
  const [trackError, setTrackError] = useState('');

  useEffect(() => {
    let cancelled = false;
    waterIssueService
      .getPublicStats()
      .then((data) => {
        if (!cancelled) setPublicStats(data);
      })
      .catch(() => {
        // Keep zero defaults if backend is unreachable on initial render
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const stats = useMemo(() => {
    const total = publicStats?.totalReports ?? 0;
    const resolved = publicStats?.resolvedReports ?? 0;
    const active = Math.max(0, total - resolved);
    const estimatedLitersSaved = publicStats?.estimatedLitersSaved ?? resolved * 3200;
    return { total, resolved, active, estimatedLitersSaved };
  }, [publicStats]);

  const executeTrackLookup = async (rawId: string) => {
    const query = rawId.trim();
    if (!query) return;
    setTrackedId(query);
    setTrackingLoading(true);
    setTrackError('');
    setTrackedData(null);
    try {
      const data = await waterIssueService.getPublicReportTracking(query);
      setTrackedData(data);
    } catch (err) {
      setTrackError(parseApiError(err, `No report found matching "${query}"`));
    } finally {
      setTrackingLoading(false);
    }
  };

  const handleTrackSearch = (e: React.FormEvent) => {
    e.preventDefault();
    void executeTrackLookup(trackQuery);
  };

  const reportIssueHref =
    currentUser?.role === 'CITIZEN' ? '/citizen/report' : '/login?next=/citizen/report';

  const dashboardHref =
    currentUser?.role === 'COORDINATOR'
      ? '/coordinator'
      : currentUser?.role === 'TECHNICIAN'
        ? '/technician'
        : currentUser?.role === 'CITIZEN'
          ? '/citizen'
          : '/login';

  return (
    <div id="home" className="min-h-screen bg-[#F4F8FB] text-[#152D3C]">
      {/* Top Bar Contract: 3 zones — Wordmark | 5 links | 1 Primary CTA */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-[#DCE6EE]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <Link to="/" className="shrink-0">
            <AquaNovaMark />
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#152D3C]">
            <a href="#home" className="hover:text-[#00B4D8] transition-colors whitespace-nowrap shrink-0">
              Home
            </a>
            <a href="#about" className="hover:text-[#00B4D8] transition-colors whitespace-nowrap shrink-0">
              About
            </a>
            <a href="#how-it-works" className="hover:text-[#00B4D8] transition-colors whitespace-nowrap shrink-0">
              How It Works
            </a>
            <a href="#impact" className="hover:text-[#00B4D8] transition-colors whitespace-nowrap shrink-0">
              Impact
            </a>
            <Link to={dashboardHref} className="hover:text-[#00B4D8] transition-colors whitespace-nowrap shrink-0">
              {currentUser ? 'Dashboard' : 'Login'}
            </Link>
          </nav>

          <div className="flex items-center shrink-0">
            <Link
              to={reportIssueHref}
              className="px-4 py-2 rounded-lg text-sm font-semibold bg-[#071B2B] text-white hover:bg-[#102C40] transition-colors whitespace-nowrap shrink-0"
            >
              Report an Issue
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="bg-[#071B2B] text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-sm font-medium text-[#00D6B5] tracking-wide">
              Every Drop Matters. Every Report Counts.
            </p>
            <h1 className="font-display text-4xl sm:text-5xl font-bold text-white leading-[1.12] tracking-tight mt-3 text-balance">
              Report Water Loss. Track Every Repair.
            </h1>
            <p className="text-base sm:text-lg text-slate-300 mt-5 leading-relaxed max-w-xl">
              Empowering communities to report water wastage and helping service teams resolve
              issues faster through transparent technology.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                to={reportIssueHref}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#00B4D8] text-[#071B2B] font-semibold text-sm hover:bg-[#00D6B5] transition-colors whitespace-nowrap shrink-0"
              >
                <span>Report an Issue</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <a
                href="#track-report"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg border border-slate-600 text-white font-medium text-sm hover:bg-[#102C40] transition-colors whitespace-nowrap shrink-0"
              >
                <Search className="w-4 h-4 text-[#00D6B5]" />
                <span>Track My Report</span>
              </a>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="h-full min-h-[280px] lg:min-h-[380px] rounded-2xl overflow-hidden border border-[#102C40] relative">
              <ResilientImage
                src={HERO_IMG}
                alt="Municipal sustainable water infrastructure and coastal reservoir"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#071B2B]/65 via-transparent to-transparent pointer-events-none" />
              <div className="absolute bottom-4 left-4 right-4 text-xs text-slate-200 flex flex-wrap items-center gap-2">
                <span>Municipal Water Conservation Network</span>
                <span aria-hidden="true">·</span>
                <span>Citizen Reporting to Field Dispatch</span>
              </div>
            </div>
          </div>
        </div>

        {/* Full-width 4-Column Platform Statistics Strip from Demo Records */}
        <div className="border-t border-[#102C40] bg-[#0B2235]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-7 grid grid-cols-2 lg:grid-cols-4 gap-6">
            <div>
              <p className="text-xs text-slate-400">Logged Municipal Reports</p>
              <p className="font-mono text-2xl sm:text-3xl font-bold text-white mt-1 tabular-nums">
                {stats.total}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-400">Verified Resolved Repairs</p>
              <p className="font-mono text-2xl sm:text-3xl font-bold text-[#00D6B5] mt-1 tabular-nums">
                {stats.resolved}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-400">Active Field Operations</p>
              <p className="font-mono text-2xl sm:text-3xl font-bold text-[#00B4D8] mt-1 tabular-nums">
                {stats.active}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-400">Estimated Water Saved</p>
              <p className="font-mono text-2xl sm:text-3xl font-bold text-white mt-1 tabular-nums">
                {stats.estimatedLitersSaved.toLocaleString()} L
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Public Quick Report Tracker */}
      <section id="track-report" className="max-w-7xl mx-auto px-4 sm:px-6 py-14">
        <div className="bg-white border border-[#DCE6EE] rounded-2xl p-6 sm:p-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div>
              <h2 className="font-display text-2xl font-bold text-[#071B2B]">
                Track a Public Water Loss Report
              </h2>
              <p className="text-sm text-[#152D3C]/75 mt-1.5 max-w-2xl">
                Enter any Report ID to inspect real-time repair progress, coordinator triage notes,
                technician assignment, and completion verification photos.
              </p>
            </div>

            <form onSubmit={handleTrackSearch} className="flex flex-wrap sm:flex-nowrap gap-2.5 w-full lg:w-auto">
              <input
                type="text"
                value={trackQuery}
                onChange={(e) => setTrackQuery(e.target.value)}
                placeholder="e.g. AN-2026-1001"
                className="flex-1 sm:w-64 px-3.5 py-2.5 rounded-lg border border-[#DCE6EE] text-sm font-mono text-[#071B2B] focus:outline-none focus:ring-2 focus:ring-[#00B4D8]"
              />
              <button
                type="submit"
                className="px-4 py-2.5 rounded-lg bg-[#071B2B] text-white text-sm font-semibold hover:bg-[#102C40] transition-colors whitespace-nowrap shrink-0"
              >
                Track Status
              </button>
            </form>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span>Try sample IDs:</span>
            {['AN-2026-1001', 'AN-2026-1002', 'AN-2026-1004', 'AN-2026-1005'].map((sample) => (
              <button
                key={sample}
                type="button"
                onClick={() => {
                  setTrackQuery(sample);
                  void executeTrackLookup(sample);
                }}
                className="font-mono text-[#0284C7] hover:underline px-1.5 py-0.5 rounded bg-[#F4F8FB]"
              >
                {sample}
              </button>
            ))}
          </div>

          {trackedId && (
            <div className="mt-6 pt-6 border-t border-[#EFF4F8]">
              {trackingLoading ? (
                <div className="p-6 text-center bg-[#F4F8FB] rounded-xl border border-[#DCE6EE]">
                  <p className="text-sm font-semibold text-[#071B2B]">
                    Looking up report {trackedId}...
                  </p>
                </div>
              ) : trackedData ? (
                <ReportTimeline
                  report={trackedData.report}
                  workOrder={trackedData.workOrder || undefined}
                  evidenceList={trackedData.repairEvidence}
                  viewerRole="PUBLIC"
                />
              ) : (
                <div className="p-6 text-center bg-[#F4F8FB] rounded-xl border border-[#DCE6EE]">
                  <p className="text-sm font-semibold text-[#071B2B]">
                    {trackError || `No report found matching "${trackedId}"`}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    Verify the Report ID (format AN-2026-XXXX) or log in to browse your submissions.
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* How AquaNova Works */}
      <section id="how-it-works" className="max-w-7xl mx-auto px-4 sm:px-6 pb-16">
        <div className="mb-8">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#071B2B] text-balance">
            How AquaNova Coordinates Water Loss Resolution
          </h2>
          <p className="text-sm sm:text-base text-[#152D3C]/75 mt-2 max-w-2xl">
            Every citizen submission moves through a transparent, role-governed workflow from
            geotagged intake to verified field repair.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {[
            {
              num: '01.',
              title: 'Citizen Pinpoints Loss',
              desc: 'Select the leak category, drop an exact OpenStreetMap pin, upload field photos, and capture observed time.',
              icon: <MapPin className="w-5 h-5 text-[#00B4D8]" />,
            },
            {
              num: '02.',
              title: 'Smart Priority & Duplicate Check',
              desc: 'AquaNova calculates an advisory priority score from facility proximity and detects nearby duplicate reports.',
              icon: <ShieldCheck className="w-5 h-5 text-[#00B4D8]" />,
            },
            {
              num: '03.',
              title: 'Coordinator Dispatches Crew',
              desc: 'Service coordinators confirm final priority, merge duplicate links without losing history, and issue work orders.',
              icon: <ClipboardCheck className="w-5 h-5 text-[#00B4D8]" />,
            },
            {
              num: '04.',
              title: 'Technician Verifies Repair',
              desc: 'Field crews log inspection notes, upload before-and-after evidence photos, and citizens rate the outcome.',
              icon: <Wrench className="w-5 h-5 text-[#00B4D8]" />,
            },
          ].map((step) => (
            <div
              key={step.num}
              className="bg-white border border-[#DCE6EE] rounded-xl p-6 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <span className="font-mono text-sm font-semibold text-[#00B4D8]">
                    {step.num}
                  </span>
                  {step.icon}
                </div>
                <h3 className="font-display text-base font-bold text-[#071B2B]">{step.title}</h3>
                <p className="text-sm text-[#152D3C]/75 mt-2 leading-relaxed">{step.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* About, Water Conservation & SDG 6 / SDG 11 */}
      <section id="about" className="bg-white border-y border-[#DCE6EE]">
        <div
          id="impact"
          className="max-w-7xl mx-auto px-4 sm:px-6 py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch"
        >
          <div className="lg:col-span-5">
            <div className="h-full min-h-[280px] rounded-2xl overflow-hidden border border-[#DCE6EE]">
              <ResilientImage
                src={SDG_IMG}
                alt="Clean municipal public drinking water station"
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          <div className="lg:col-span-7 flex flex-col justify-center">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#071B2B] text-balance">
              Built for Sustainable Urban Water Stewardship
            </h2>
            <p className="text-sm sm:text-base text-[#152D3C]/80 mt-3 leading-relaxed">
              Unreported main leaks, dripping public standpipes, and overflowing municipal tanks
              cost cities millions of liters of treated drinking water every month. AquaNova bridges
              civic observation with municipal accountability.
            </p>

            <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div className="p-5 rounded-xl bg-[#F4F8FB] border border-[#DCE6EE]">
                <div className="flex items-center gap-2.5 text-[#071B2B] font-display font-bold text-base">
                  <Droplets className="w-5 h-5 text-[#00B4D8]" />
                  <span>SDG 6 — Clean Water &amp; Sanitation</span>
                </div>
                <p className="text-xs sm:text-sm text-[#152D3C]/75 mt-2 leading-relaxed">
                  Directly supports Target 6.4 by cutting distribution losses, accelerating valve
                  repairs, and safeguarding clean municipal supply for schools and hospitals.
                </p>
              </div>

              <div className="p-5 rounded-xl bg-[#F4F8FB] border border-[#DCE6EE]">
                <div className="flex items-center gap-2.5 text-[#071B2B] font-display font-bold text-base">
                  <Globe2 className="w-5 h-5 text-[#00D6B5]" />
                  <span>SDG 11 — Sustainable Cities</span>
                </div>
                <p className="text-xs sm:text-sm text-[#152D3C]/75 mt-2 leading-relaxed">
                  Strengthens inclusive civic participation and resilient urban infrastructure
                  through open reporting timelines and verifiable repair evidence.
                </p>
              </div>
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-4">
              <Link
                to="/login"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#071B2B] text-white text-sm font-semibold hover:bg-[#102C40] transition-colors"
              >
                <span>Open Role Demo Portal</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <div className="flex items-center gap-2 text-xs text-slate-600">
                <CheckCircle2 className="w-4 h-4 text-[#16A34A]" />
                <span>Citizen, Coordinator &amp; Field Technician views ready</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[#071B2B] text-slate-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-3 gap-8">
          <div>
            <AquaNovaMark dark />
            <p className="text-xs text-slate-400 mt-3 max-w-xs leading-relaxed">
              Every Drop Matters. Every Report Counts. Civic water-loss reporting and field repair
              coordination platform.
            </p>
          </div>

          <div>
            <h3 className="font-display text-sm font-semibold text-white">Platform Navigation</h3>
            <ul className="mt-3 space-y-2 text-xs">
              <li>
                <a href="#how-it-works" className="hover:text-[#00B4D8]">
                  How AquaNova Works
                </a>
              </li>
              <li>
                <a href="#track-report" className="hover:text-[#00B4D8]">
                  Track Public Report
                </a>
              </li>
              <li>
                <Link to="/login" className="hover:text-[#00B4D8]">
                  Demo Role Login
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-display text-sm font-semibold text-white">
              Municipal Water Support Desk
            </h3>
            <div className="mt-3 space-y-2 text-xs text-slate-400">
              <p className="flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 text-[#00B4D8]" />
                <span>support@aquanova-civic.org</span>
              </p>
              <p className="flex items-center gap-2">
                <Phone className="w-3.5 h-3.5 text-[#00B4D8]" />
                <span className="font-mono">+1 (206) 555-0100 (24/7 Dispatch)</span>
              </p>
            </div>
          </div>
        </div>
        <div className="border-t border-[#102C40] py-4 px-4 sm:px-6 text-center text-xs text-slate-400">
          AquaNova Civic Water Conservation Platform · Built for SDG 6 &amp; SDG 11
        </div>
      </footer>
    </div>
  );
};
