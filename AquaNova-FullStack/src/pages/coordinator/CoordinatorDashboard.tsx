import React, { useMemo, useState } from 'react';
import { Link, Route, Routes, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  Edit3,
  GitMerge,
  LayoutDashboard,
  Map as MapIcon,
  Phone,
  Power,
  Search,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAquaNova } from '../../context/AquaNovaContext';
import {
  CATEGORY_LABELS,
  IssueCategory,
  IssueStatus,
  MUNICIPAL_AREAS,
  PRIORITY_COLORS,
  PriorityLevel,
  STATUS_LABELS,
  TechnicianAvailability,
  TechnicianProfile,
  WaterIssue,
} from '../../types/aquanova';
import { calculateDistanceMeters, findDuplicateCandidates } from '../../utils/priorityEngine';
import { DashboardLayout, NavItem } from '../../components/common/DashboardLayout';
import { PriorityBadge, StatusBadge } from '../../components/common/StatusDisplay';
import { CoordinatorLiveMap } from '../../components/maps/CoordinatorLiveMap';
import {
  AssignTechnicianModal,
  DuplicateDetectModal,
  PriorityManageModal,
  ReportDetailModal,
  TechnicianFormModal,
} from '../../components/coordinator/CoordinatorModals';

const COORDINATOR_NAV: NavItem[] = [
  { label: 'Operations Overview', to: '/coordinator', icon: <LayoutDashboard className="w-4 h-4" /> },
  { label: 'Live Water Map', to: '/coordinator/map', icon: <MapIcon className="w-4 h-4" /> },
  { label: 'Report Management', to: '/coordinator/reports', icon: <ClipboardList className="w-4 h-4" /> },
  { label: 'Duplicate Detection', to: '/coordinator/duplicates', icon: <GitMerge className="w-4 h-4" /> },
  { label: 'Field Technicians', to: '/coordinator/technicians', icon: <Users className="w-4 h-4" /> },
  { label: 'Service Analytics', to: '/coordinator/analytics', icon: <BarChart3 className="w-4 h-4" /> },
];

type KpiFilterPreset =
  | 'ALL'
  | 'NEW'
  | 'HIGH'
  | 'MEDIUM'
  | 'LOW'
  | 'UNASSIGNED'
  | 'ACTIVE_WO'
  | 'RESOLVED';

const ReportManagementSection: React.FC<{
  activePreset: KpiFilterPreset;
  onPresetChange: (preset: KpiFilterPreset) => void;
  onViewDetails: (r: WaterIssue) => void;
  onChangePriority: (r: WaterIssue) => void;
  onDetectDuplicates: (r: WaterIssue) => void;
  onAssignTech: (r: WaterIssue) => void;
}> = ({
  activePreset,
  onPresetChange,
  onViewDetails,
  onChangePriority,
  onDetectDuplicates,
  onAssignTech,
}) => {
  const { reports, technicians, updateReportStatus } = useAquaNova();
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<IssueCategory | 'ALL'>('ALL');
  const [priorityFilter, setPriorityFilter] = useState<PriorityLevel | 'ALL'>('ALL');
  const [statusFilter, setStatusFilter] = useState<IssueStatus | 'ALL'>('ALL');
  const [areaFilter, setAreaFilter] = useState<string>('ALL');
  const [techFilter, setTechFilter] = useState<string>('ALL');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = 6;

  const filtered = useMemo(() => {
    return reports
      .filter((r) => {
        if (activePreset === 'NEW' && r.status !== 'SUBMITTED') return false;
        if (activePreset === 'HIGH' && (r.finalPriority !== 'HIGH' || r.status === 'RESOLVED')) {
          return false;
        }
        if (
          activePreset === 'MEDIUM' &&
          (r.finalPriority !== 'MEDIUM' || r.status === 'RESOLVED')
        ) {
          return false;
        }
        if (activePreset === 'LOW' && (r.finalPriority !== 'LOW' || r.status === 'RESOLVED')) {
          return false;
        }
        if (activePreset === 'UNASSIGNED' && (r.assignedTechnicianId || r.status === 'RESOLVED')) {
          return false;
        }
        if (
          activePreset === 'ACTIVE_WO' &&
          (!r.workOrderId || r.status === 'RESOLVED')
        ) {
          return false;
        }
        if (activePreset === 'RESOLVED' && r.status !== 'RESOLVED') return false;

        if (categoryFilter !== 'ALL' && r.category !== categoryFilter) return false;
        if (priorityFilter !== 'ALL' && r.finalPriority !== priorityFilter) return false;
        if (statusFilter !== 'ALL' && r.status !== statusFilter) return false;
        if (areaFilter !== 'ALL' && r.area !== areaFilter) return false;
        if (techFilter !== 'ALL' && r.assignedTechnicianId !== techFilter) return false;

        const subDate = r.submittedAt.slice(0, 10);
        if (dateFrom && subDate < dateFrom) return false;
        if (dateTo && subDate > dateTo) return false;

        if (search.trim()) {
          const q = search.toLowerCase();
          const hit =
            r.id.toLowerCase().includes(q) ||
            r.reporterName.toLowerCase().includes(q) ||
            r.address.toLowerCase().includes(q) ||
            r.description.toLowerCase().includes(q);
          if (!hit) return false;
        }
        return true;
      })
      .sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime());
  }, [
    reports,
    activePreset,
    categoryFilter,
    priorityFilter,
    statusFilter,
    areaFilter,
    techFilter,
    dateFrom,
    dateTo,
    search,
  ]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const clearAllFilters = () => {
    onPresetChange('ALL');
    setSearch('');
    setCategoryFilter('ALL');
    setPriorityFilter('ALL');
    setStatusFilter('ALL');
    setAreaFilter('ALL');
    setTechFilter('ALL');
    setDateFrom('');
    setDateTo('');
    setPage(1);
  };

  return (
    <div className="bg-white border border-[#DCE6EE] rounded-xl overflow-hidden">
      <div className="p-4 sm:p-5 border-b border-[#DCE6EE] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-bold text-[#071B2B]">
              Report Management Queue
            </h2>
            <p className="text-xs text-slate-500">
              Showing {filtered.length} of {reports.length} reports
              {activePreset !== 'ALL' ? ` · Active KPI Filter: ${activePreset.replace('_', ' ')}` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={clearAllFilters}
            className="text-xs font-semibold text-[#00B4D8] hover:underline"
          >
            Reset Filters
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7 gap-2.5">
          <div className="relative xl:col-span-2">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search ID, reporter, street..."
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-[#DCE6EE] text-xs focus:outline-none focus:ring-2 focus:ring-[#00B4D8]"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value as IssueCategory | 'ALL');
              setPage(1);
            }}
            className="px-2.5 py-2 rounded-lg border border-[#DCE6EE] text-xs bg-white"
          >
            <option value="ALL">All Categories</option>
            {(Object.keys(CATEGORY_LABELS) as IssueCategory[]).map((c) => (
              <option key={c} value={c}>
                {CATEGORY_LABELS[c]}
              </option>
            ))}
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => {
              setPriorityFilter(e.target.value as PriorityLevel | 'ALL');
              setPage(1);
            }}
            className="px-2.5 py-2 rounded-lg border border-[#DCE6EE] text-xs bg-white"
          >
            <option value="ALL">All Priorities</option>
            <option value="HIGH">High</option>
            <option value="MEDIUM">Medium</option>
            <option value="LOW">Low</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as IssueStatus | 'ALL');
              setPage(1);
            }}
            className="px-2.5 py-2 rounded-lg border border-[#DCE6EE] text-xs bg-white"
          >
            <option value="ALL">All Statuses</option>
            {(Object.keys(STATUS_LABELS) as IssueStatus[]).map((s) => (
              <option key={s} value={s}>
                {STATUS_LABELS[s]}
              </option>
            ))}
          </select>

          <select
            value={areaFilter}
            onChange={(e) => {
              setAreaFilter(e.target.value);
              setPage(1);
            }}
            className="px-2.5 py-2 rounded-lg border border-[#DCE6EE] text-xs bg-white"
          >
            <option value="ALL">All Areas</option>
            {MUNICIPAL_AREAS.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>

          <select
            value={techFilter}
            onChange={(e) => {
              setTechFilter(e.target.value);
              setPage(1);
            }}
            className="px-2.5 py-2 rounded-lg border border-[#DCE6EE] text-xs bg-white"
          >
            <option value="ALL">All Technicians</option>
            {technicians.map((t) => (
              <option key={t.id} value={t.id}>
                {t.fullName}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
          <span>Date Range:</span>
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="px-2.5 py-1 rounded border border-[#DCE6EE] font-mono text-xs text-[#071B2B]"
          />
          <span>to</span>
          <input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="px-2.5 py-1 rounded border border-[#DCE6EE] font-mono text-xs text-[#071B2B]"
          />
        </div>
      </div>

      {/* Data Table */}
      {paginated.length === 0 ? (
        <div className="p-10 text-center">
          <p className="text-sm font-semibold text-[#071B2B]">No reports match your filters</p>
          <p className="text-xs text-slate-500 mt-1">Reset filters to inspect all municipal logs.</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F4F8FB] border-b border-[#DCE6EE] text-xs font-semibold text-[#152D3C]">
                <th className="py-3 px-3">Report ID</th>
                <th className="py-3 px-3">Issue Category</th>
                <th className="py-3 px-3">Reporter</th>
                <th className="py-3 px-3">Location</th>
                <th className="py-3 px-3">Reported</th>
                <th className="py-3 px-3">Suggested</th>
                <th className="py-3 px-3">Final Priority</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3">Technician</th>
                <th className="py-3 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFF4F8] text-xs">
              {paginated.map((r) => (
                <tr key={r.id} className="hover:bg-[#F4F8FB]/70">
                  <td className="py-3 px-3 font-mono font-semibold text-[#071B2B] whitespace-nowrap">
                    <div>{r.id}</div>
                    {r.isDuplicate && (
                      <span className="text-[10px] font-sans text-[#0284C7]">
                        Dup → {r.canonicalReportId}
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-3 font-medium text-[#152D3C]">
                    {CATEGORY_LABELS[r.category]}
                  </td>
                  <td className="py-3 px-3 text-[#152D3C] whitespace-nowrap">{r.reporterName}</td>
                  <td className="py-3 px-3 max-w-[190px]">
                    <p className="truncate font-medium text-[#071B2B]">{r.address}</p>
                    <p className="text-[11px] text-slate-500">{r.area}</p>
                  </td>
                  <td className="py-3 px-3 font-mono text-slate-500 whitespace-nowrap">
                    {new Date(r.submittedAt).toLocaleDateString()}
                  </td>
                  <td className="py-3 px-3">
                    <span className="font-mono text-[11px] font-semibold text-slate-600">
                      {r.suggestedPriority} ({r.suggestedPriorityScore})
                    </span>
                  </td>
                  <td className="py-3 px-3">
                    <PriorityBadge
                      priority={r.finalPriority}
                      resolved={r.status === 'RESOLVED'}
                    />
                  </td>
                  <td className="py-3 px-3">
                    <StatusBadge status={r.status} />
                  </td>
                  <td className="py-3 px-3 whitespace-nowrap text-[#152D3C]">
                    {r.assignedTechnicianName || (
                      <span className="text-slate-400">Unassigned</span>
                    )}
                  </td>
                  <td className="py-3 px-3 text-right">
                    <div className="inline-flex items-center justify-end gap-1 flex-wrap">
                      <button
                        type="button"
                        onClick={() => onViewDetails(r)}
                        className="px-2 py-1 rounded border border-[#DCE6EE] bg-white hover:bg-[#F4F8FB] font-semibold text-[#071B2B]"
                      >
                        Details
                      </button>
                      {r.status === 'SUBMITTED' && (
                        <button
                          type="button"
                          onClick={() => {
                            void updateReportStatus(r.id, 'UNDER_REVIEW', 'Reviewed by coordinator');
                          }}
                          className="px-2 py-1 rounded border border-[#00B4D8]/40 bg-[#00B4D8]/10 text-[#0284C7] font-semibold"
                        >
                          Review
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onChangePriority(r)}
                        className="px-2 py-1 rounded border border-[#DCE6EE] bg-white hover:bg-[#F4F8FB] font-medium text-[#152D3C]"
                        title="Change Final Priority"
                      >
                        Priority
                      </button>
                      <button
                        type="button"
                        onClick={() => onDetectDuplicates(r)}
                        className="px-2 py-1 rounded border border-[#DCE6EE] bg-white hover:bg-[#F4F8FB] font-medium text-[#152D3C]"
                        title="Detect Duplicates"
                      >
                        Duplicates
                      </button>
                      <button
                        type="button"
                        onClick={() => onAssignTech(r)}
                        className="px-2 py-1 rounded bg-[#071B2B] text-white font-semibold hover:bg-[#102C40]"
                      >
                        {r.assignedTechnicianId ? 'Reassign' : 'Assign'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination */}
      <div className="px-4 py-3 border-t border-[#DCE6EE] flex items-center justify-between text-xs text-slate-600">
        <span>
          Page <strong className="font-mono">{safePage}</strong> of{' '}
          <strong className="font-mono">{totalPages}</strong>
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="px-3 py-1 rounded border border-[#DCE6EE] disabled:opacity-40 hover:bg-[#F4F8FB]"
          >
            Previous
          </button>
          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="px-3 py-1 rounded border border-[#DCE6EE] disabled:opacity-40 hover:bg-[#F4F8FB]"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
};

export const CoordinatorDashboard: React.FC = () => {
  const { reports, workOrders, technicians, toggleTechnicianActive } = useAquaNova();
  const navigate = useNavigate();

  const [kpiPreset, setKpiPreset] = useState<KpiFilterPreset>('ALL');
  const [detailReport, setDetailReport] = useState<WaterIssue | null>(null);
  const [priorityReport, setPriorityReport] = useState<WaterIssue | null>(null);
  const [assignReport, setAssignReport] = useState<WaterIssue | null>(null);
  const [duplicateReport, setDuplicateReport] = useState<WaterIssue | null>(null);
  const [techModalOpen, setTechModalOpen] = useState(false);
  const [editingTech, setEditingTech] = useState<TechnicianProfile | null>(null);
  const [confirmToggleTech, setConfirmToggleTech] = useState<TechnicianProfile | null>(null);
  const [togglingTech, setTogglingTech] = useState(false);

  const openAddTechnician = () => {
    setEditingTech(null);
    setTechModalOpen(true);
  };

  const openEditTechnician = (tech: TechnicianProfile) => {
    setEditingTech(tech);
    setTechModalOpen(true);
  };

  const kpis = useMemo(() => {
    const total = reports.length;
    const newReports = reports.filter((r) => r.status === 'SUBMITTED').length;
    const high = reports.filter((r) => r.finalPriority === 'HIGH' && r.status !== 'RESOLVED').length;
    const medium = reports.filter(
      (r) => r.finalPriority === 'MEDIUM' && r.status !== 'RESOLVED'
    ).length;
    const low = reports.filter((r) => r.finalPriority === 'LOW' && r.status !== 'RESOLVED').length;
    const unassigned = reports.filter(
      (r) => !r.assignedTechnicianId && r.status !== 'RESOLVED'
    ).length;
    const activeWo = workOrders.filter((w) => w.status !== 'RESOLVED').length;
    const resolved = reports.filter((r) => r.status === 'RESOLVED').length;
    return { total, newReports, high, medium, low, unassigned, activeWo, resolved };
  }, [reports, workOrders]);

  // Alert Management calculations
  const alerts = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    const items: {
      id: string;
      severity: 'CRITICAL' | 'WARNING' | 'INFO';
      title: string;
      detail: string;
      report?: WaterIssue;
    }[] = [];

    reports
      .filter((r) => r.finalPriority === 'HIGH' && !r.assignedTechnicianId && r.status !== 'RESOLVED')
      .forEach((r) => {
        items.push({
          id: `al-unassigned-high-${r.id}`,
          severity: 'CRITICAL',
          title: `Unassigned High-Priority Report (${r.id})`,
          detail: `${r.address} · ${CATEGORY_LABELS[r.category]}`,
          report: r,
        });
      });

    workOrders
      .filter((w) => w.status !== 'RESOLVED' && w.targetCompletionDate < today)
      .forEach((w) => {
        const rep = reports.find((r) => r.id === w.reportId);
        items.push({
          id: `al-overdue-${w.id}`,
          severity: 'CRITICAL',
          title: `Overdue Work Order (${w.id})`,
          detail: `Target ${w.targetCompletionDate} passed · Assigned to ${w.technicianName}`,
          report: rep,
        });
      });

    reports
      .filter((r) => r.status === 'SUBMITTED')
      .forEach((r) => {
        items.push({
          id: `al-review-${r.id}`,
          severity: 'WARNING',
          title: `Awaiting Coordinator Review (${r.id})`,
          detail: `${r.area} · Suggested ${r.suggestedPriority}`,
          report: r,
        });
      });

    // Repeated issue locations within 150m
    const openReports = reports.filter((r) => r.status !== 'RESOLVED' && !r.isDuplicate);
    for (let i = 0; i < openReports.length; i++) {
      for (let j = i + 1; j < openReports.length; j++) {
        const dist = calculateDistanceMeters(
          openReports[i].latitude,
          openReports[i].longitude,
          openReports[j].latitude,
          openReports[j].longitude
        );
        if (dist <= 150) {
          items.push({
            id: `al-cluster-${openReports[i].id}-${openReports[j].id}`,
            severity: 'INFO',
            title: `Repeated Location Cluster (${dist}m apart)`,
            detail: `${openReports[i].id} & ${openReports[j].id} in ${openReports[i].area}`,
            report: openReports[i],
          });
        }
      }
    }

    return items;
  }, [reports, workOrders]);

  const OverviewPage = () => (
    <div className="space-y-6">
      {/* 8 Clickable KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-8 gap-3">
        {(
          [
            ['ALL', 'Total Reports', kpis.total, 'text-[#071B2B]'],
            ['NEW', 'New Reports', kpis.newReports, 'text-[#0284C7]'],
            ['HIGH', 'High Priority', kpis.high, 'text-[#DC2626]'],
            ['MEDIUM', 'Medium Priority', kpis.medium, 'text-[#F59E0B]'],
            ['LOW', 'Low Priority', kpis.low, 'text-[#16A34A]'],
            ['UNASSIGNED', 'Unassigned', kpis.unassigned, 'text-[#DC2626]'],
            ['ACTIVE_WO', 'Active Work Orders', kpis.activeWo, 'text-[#00B4D8]'],
            ['RESOLVED', 'Resolved Reports', kpis.resolved, 'text-[#2563EB]'],
          ] as [KpiFilterPreset, string, number, string][]
        ).map(([preset, label, value, color]) => {
          const active = kpiPreset === preset;
          return (
            <button
              key={preset}
              type="button"
              onClick={() => setKpiPreset(preset)}
              className={`text-left bg-white border rounded-xl p-3.5 transition-colors ${
                active
                  ? 'border-[#00B4D8] ring-2 ring-[#00B4D8]/20'
                  : 'border-[#DCE6EE] hover:border-[#00B4D8]'
              }`}
            >
              <p className="text-[11px] font-medium text-slate-500 truncate">{label}</p>
              <p className={`font-mono text-2xl font-bold mt-1.5 tabular-nums ${color}`}>
                {value}
              </p>
            </button>
          );
        })}
      </div>

      {/* Alert Management & Live Map Preview Banner */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-[#DCE6EE] rounded-xl p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-display text-base font-bold text-[#071B2B]">
              Operations Alert Center ({alerts.length})
            </h2>
            <span className="text-xs text-slate-500">Live priority &amp; SLA triggers</span>
          </div>
          <div className="space-y-2.5 max-h-64 overflow-y-auto">
            {alerts.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">
                All SLAs nominal — no urgent coordinator alerts.
              </p>
            ) : (
              alerts.map((al) => (
                <div
                  key={al.id}
                  className="p-3 rounded-lg border border-[#DCE6EE] bg-[#F4F8FB] flex items-center justify-between gap-3"
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <AlertTriangle
                      className={`w-4 h-4 shrink-0 mt-0.5 ${
                        al.severity === 'CRITICAL'
                          ? 'text-[#DC2626]'
                          : al.severity === 'WARNING'
                            ? 'text-[#F59E0B]'
                            : 'text-[#00B4D8]'
                      }`}
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#071B2B] truncate">{al.title}</p>
                      <p className="text-xs text-slate-600 truncate">{al.detail}</p>
                    </div>
                  </div>
                  {al.report && (
                    <button
                      type="button"
                      onClick={() => setDetailReport(al.report!)}
                      className="px-2.5 py-1 rounded bg-white border border-[#DCE6EE] text-[11px] font-semibold text-[#071B2B] hover:border-[#00B4D8] shrink-0"
                    >
                      Inspect
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>

        <div className="lg:col-span-5 bg-[#071B2B] text-white rounded-xl p-6 flex flex-col justify-between">
          <div>
            <p className="text-xs font-semibold text-[#00D6B5]">Live Geographic Operations</p>
            <h2 className="font-display text-xl font-bold text-white mt-1.5">
              Interactive Municipal Water Loss Map
            </h2>
            <p className="text-xs text-slate-300 mt-2 leading-relaxed">
              Inspect clustered OpenStreetMap pins color-coded by High (Red), Medium (Orange), Low
              (Green), and Resolved (Blue) priority with live status popups.
            </p>
          </div>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link
              to="/coordinator/map"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#00B4D8] text-[#071B2B] text-xs font-bold hover:bg-[#00D6B5] transition-colors"
            >
              <MapIcon className="w-4 h-4" />
              <span>Open Full-Page Live Map</span>
            </Link>
            <button
              type="button"
              onClick={() => navigate('/coordinator/duplicates')}
              className="px-4 py-2.5 rounded-lg border border-slate-600 text-xs font-semibold text-white hover:bg-[#102C40]"
            >
              Scan Duplicates
            </button>
          </div>
        </div>
      </div>

      {/* Dedicated Technician Management Quick Strip */}
      <div className="bg-white border border-[#DCE6EE] rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-[#00B4D8]" />
            <h2 className="font-display text-base font-bold text-[#071B2B]">
              Technician Management
            </h2>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            {technicians.filter((t) => t.active).length} active field technicians ·{' '}
            {technicians.filter((t) => t.active && t.availability === 'AVAILABLE').length}{' '}
            available for dispatch ·{' '}
            {workOrders.filter((w) => w.status !== 'RESOLVED').length} active work orders
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => navigate('/coordinator/technicians')}
            className="px-3.5 py-2 rounded-lg border border-[#DCE6EE] text-xs font-semibold text-[#071B2B] hover:bg-[#F4F8FB]"
          >
            Manage Field Crew ({technicians.length})
          </button>
          <button
            type="button"
            onClick={openAddTechnician}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#071B2B] text-white text-xs font-semibold hover:bg-[#102C40]"
          >
            <UserPlus className="w-4 h-4 text-[#00D6B5]" />
            <span>+ Add Technician</span>
          </button>
        </div>
      </div>

      {/* Report Management Table */}
      <ReportManagementSection
        activePreset={kpiPreset}
        onPresetChange={setKpiPreset}
        onViewDetails={setDetailReport}
        onChangePriority={setPriorityReport}
        onDetectDuplicates={setDuplicateReport}
        onAssignTech={setAssignReport}
      />
    </div>
  );

  const DuplicatesExplorerPage = () => {
    const unresolved = reports.filter((r) => r.status !== 'RESOLVED');
    const duplicatePairs = useMemo(() => {
      return unresolved
        .map((r) => ({
          report: r,
          candidates: findDuplicateCandidates(r, reports),
        }))
        .filter((x) => x.candidates.length > 0);
    }, [unresolved, reports]);

    return (
      <div className="space-y-4">
        <div className="bg-white border border-[#DCE6EE] rounded-xl p-5">
          <h2 className="font-display text-lg font-bold text-[#071B2B]">
            Intelligent Duplicate Detection Queue
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Compares category, coordinate proximity, and description similarity across unresolved
            reports. Duplicate reports are linked—never deleted—to preserve citizen history.
          </p>
        </div>

        {duplicatePairs.length === 0 ? (
          <div className="bg-white border border-[#DCE6EE] rounded-xl p-10 text-center">
            <CheckCircle2 className="w-8 h-8 text-[#16A34A] mx-auto mb-2" />
            <p className="text-sm font-semibold text-[#071B2B]">No unlinked duplicate clusters</p>
          </div>
        ) : (
          <div className="space-y-3">
            {duplicatePairs.map(({ report, candidates }) => (
              <div
                key={report.id}
                className="bg-white border border-[#DCE6EE] rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-mono font-bold text-[#071B2B]">{report.id}</span>
                    <span className="text-slate-400">·</span>
                    <span>{CATEGORY_LABELS[report.category]}</span>
                    <span className="text-slate-400">·</span>
                    <span className="font-semibold text-[#F59E0B]">
                      {candidates.length} possible duplicate match(es)
                    </span>
                    {report.isDuplicate && (
                      <span className="text-[#0284C7] font-semibold">
                        (Linked → {report.canonicalReportId})
                      </span>
                    )}
                  </div>
                  <p className="text-sm font-semibold text-[#071B2B] mt-1">{report.address}</p>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Top match: <strong className="font-mono">{candidates[0].candidateReport.id}</strong>{' '}
                    ({candidates[0].similarityPercent}% similarity ·{' '}
                    {candidates[0].distanceMeters}m away)
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setDuplicateReport(report)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#071B2B] text-white text-xs font-semibold hover:bg-[#102C40] shrink-0"
                >
                  <GitMerge className="w-4 h-4" />
                  <span>Compare &amp; Link</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  const TechniciansPage = () => {
    const [techSearch, setTechSearch] = useState('');
    const [availabilityFilter, setAvailabilityFilter] = useState<
      'ALL' | TechnicianAvailability
    >('ALL');
    const [activeFilter, setActiveFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');
    const [expandedTechIds, setExpandedTechIds] = useState<Record<string, boolean>>({});

    const filteredTechnicians = useMemo(() => {
      return technicians.filter((t) => {
        if (availabilityFilter !== 'ALL' && t.availability !== availabilityFilter) return false;
        if (activeFilter === 'ACTIVE' && !t.active) return false;
        if (activeFilter === 'INACTIVE' && t.active) return false;
        if (techSearch.trim()) {
          const q = techSearch.toLowerCase();
          const hit =
            t.id.toLowerCase().includes(q) ||
            t.fullName.toLowerCase().includes(q) ||
            t.email.toLowerCase().includes(q) ||
            t.phone.toLowerCase().includes(q) ||
            t.area.toLowerCase().includes(q) ||
            t.specialty.toLowerCase().includes(q);
          if (!hit) return false;
        }
        return true;
      });
    }, [technicians, techSearch, availabilityFilter, activeFilter]);

    const toggleExpandOrders = (id: string) => {
      setExpandedTechIds((prev) => ({ ...prev, [id]: !prev[id] }));
    };

    const activeCount = technicians.filter((t) => t.active).length;
    const availableCount = technicians.filter(
      (t) => t.active && t.availability === 'AVAILABLE'
    ).length;

    return (
      <div className="space-y-6">
        {/* Technician Management Header Bar */}
        <div className="bg-white border border-[#DCE6EE] rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold text-[#071B2B]">
              Technician Management
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Onboard field technicians, monitor workload capacity, inspect assigned work orders,
              and manage account activation status.
            </p>
          </div>
          <button
            type="button"
            onClick={openAddTechnician}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#071B2B] text-white text-xs font-semibold hover:bg-[#102C40] whitespace-nowrap shrink-0"
          >
            <UserPlus className="w-4 h-4 text-[#00D6B5]" />
            <span>+ Add Technician</span>
          </button>
        </div>

        {/* Summary Strip & Search Controls */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="bg-white border border-[#DCE6EE] rounded-xl p-4">
            <p className="text-xs text-slate-500">Total Technicians</p>
            <p className="font-mono text-2xl font-bold text-[#071B2B] mt-1 tabular-nums">
              {technicians.length}
            </p>
          </div>
          <div className="bg-white border border-[#DCE6EE] rounded-xl p-4">
            <p className="text-xs text-slate-500">Active Accounts</p>
            <p className="font-mono text-2xl font-bold text-[#16A34A] mt-1 tabular-nums">
              {activeCount}
            </p>
          </div>
          <div className="bg-white border border-[#DCE6EE] rounded-xl p-4">
            <p className="text-xs text-slate-500">Available for Dispatch</p>
            <p className="font-mono text-2xl font-bold text-[#00B4D8] mt-1 tabular-nums">
              {availableCount}
            </p>
          </div>
          <div className="bg-white border border-[#DCE6EE] rounded-xl p-4">
            <p className="text-xs text-slate-500">Active Assigned Jobs</p>
            <p className="font-mono text-2xl font-bold text-[#2563EB] mt-1 tabular-nums">
              {workOrders.filter((w) => w.status !== 'RESOLVED').length}
            </p>
          </div>
        </div>

        <div className="bg-white border border-[#DCE6EE] rounded-xl p-4 flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={techSearch}
              onChange={(e) => setTechSearch(e.target.value)}
              placeholder="Search by technician name, ID, ward, email, or specialty..."
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-[#DCE6EE] text-xs focus:outline-none focus:ring-2 focus:ring-[#00B4D8]"
            />
          </div>

          <select
            value={availabilityFilter}
            onChange={(e) =>
              setAvailabilityFilter(e.target.value as 'ALL' | TechnicianAvailability)
            }
            className="px-3 py-2 rounded-lg border border-[#DCE6EE] text-xs bg-white"
          >
            <option value="ALL">All Availability</option>
            <option value="AVAILABLE">Available</option>
            <option value="BUSY">Busy</option>
            <option value="OFF_DUTY">Off Duty</option>
          </select>

          <select
            value={activeFilter}
            onChange={(e) =>
              setActiveFilter(e.target.value as 'ALL' | 'ACTIVE' | 'INACTIVE')
            }
            className="px-3 py-2 rounded-lg border border-[#DCE6EE] text-xs bg-white"
          >
            <option value="ALL">All Accounts</option>
            <option value="ACTIVE">Active Only</option>
            <option value="INACTIVE">Deactivated Only</option>
          </select>
        </div>

        {filteredTechnicians.length === 0 ? (
          <div className="bg-white border border-[#DCE6EE] rounded-xl p-10 text-center">
            <p className="text-sm font-semibold text-[#071B2B]">
              No technicians match your search filters
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Clear the search query or click "+ Add Technician" to register a new field technician.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {filteredTechnicians.map((tech) => {
              const assignedWos = workOrders.filter((w) => w.technicianId === tech.id);
              const activeJobs = assignedWos.filter((w) => w.status !== 'RESOLVED');
              const completedJobs = assignedWos.filter((w) => w.status === 'RESOLVED');
              const capacityPct = Math.min(
                100,
                Math.round((activeJobs.length / Math.max(1, tech.maxConcurrentJobs)) * 100)
              );
              const isExpanded = Boolean(expandedTechIds[tech.id]);

              return (
                <div
                  key={tech.id}
                  className={`bg-white border rounded-xl p-5 space-y-4 ${
                    tech.active ? 'border-[#DCE6EE]' : 'border-slate-200 bg-slate-50/60'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[11px] font-semibold text-[#00B4D8]">
                          {tech.id}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            tech.active
                              ? 'bg-[#16A34A]/10 text-[#15803D]'
                              : 'bg-[#DC2626]/10 text-[#DC2626]'
                          }`}
                        >
                          {tech.active ? 'ACTIVE' : 'INACTIVE'}
                        </span>
                      </div>
                      <h3 className="font-display text-base font-bold text-[#071B2B] mt-1">
                        {tech.fullName}
                      </h3>
                      <p className="text-xs text-slate-600">{tech.specialty}</p>
                      <p className="text-xs text-[#152D3C] mt-0.5">
                        Assigned Area: <strong>{tech.area}</strong>
                      </p>
                    </div>

                    <span
                      className={`px-2.5 py-1 rounded-md text-xs font-semibold shrink-0 ${
                        tech.availability === 'AVAILABLE'
                          ? 'bg-[#16A34A]/10 text-[#15803D]'
                          : tech.availability === 'BUSY'
                            ? 'bg-[#F59E0B]/15 text-[#B45309]'
                            : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {tech.availability}
                    </span>
                  </div>

                  {/* Workload KPI Grid + Capacity Bar */}
                  <div className="bg-[#F4F8FB] border border-[#DCE6EE] rounded-lg p-3 space-y-2.5">
                    <div className="grid grid-cols-3 gap-3 text-center">
                      <div>
                        <p className="text-[11px] text-slate-500">Assigned Orders</p>
                        <p className="font-mono text-lg font-bold text-[#071B2B] tabular-nums">
                          {assignedWos.length}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-slate-500">Active Workload</p>
                        <p className="font-mono text-lg font-bold text-[#00B4D8] tabular-nums">
                          {activeJobs.length}/{tech.maxConcurrentJobs}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-slate-500">Completed</p>
                        <p className="font-mono text-lg font-bold text-[#2563EB] tabular-nums">
                          {completedJobs.length}
                        </p>
                      </div>
                    </div>
                    <div>
                      <div className="flex items-center justify-between text-[11px] text-slate-500 mb-1">
                        <span>Crew Utilization</span>
                        <span className="font-mono font-semibold text-[#071B2B]">
                          {capacityPct}%
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-white border border-[#DCE6EE] overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            capacityPct >= 85
                              ? 'bg-[#DC2626]'
                              : capacityPct >= 60
                                ? 'bg-[#F59E0B]'
                                : 'bg-[#00B4D8]'
                          }`}
                          style={{ width: `${capacityPct}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="text-xs text-slate-600 flex flex-wrap items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 font-mono">
                      <Phone className="w-3.5 h-3.5 text-[#00B4D8]" />
                      {tech.phone}
                    </span>
                    <span className="truncate">{tech.email}</span>
                  </div>

                  {/* Actions */}
                  <div className="pt-3 border-t border-[#EFF4F8] flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => toggleExpandOrders(tech.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DCE6EE] text-xs font-semibold text-[#071B2B] hover:bg-[#F4F8FB]"
                    >
                      <span>Assigned Work Orders ({assignedWos.length})</span>
                      {isExpanded ? (
                        <ChevronUp className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5" />
                      )}
                    </button>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEditTechnician(tech)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#DCE6EE] text-xs font-semibold text-[#071B2B] hover:bg-[#F4F8FB]"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmToggleTech(tech)}
                        className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border text-xs font-semibold ${
                          tech.active
                            ? 'border-[#DC2626]/35 text-[#DC2626] hover:bg-[#DC2626]/8'
                            : 'border-[#16A34A]/35 text-[#15803D] hover:bg-[#16A34A]/8'
                        }`}
                      >
                        <Power className="w-3.5 h-3.5" />
                        <span>{tech.active ? 'Deactivate' : 'Activate'}</span>
                      </button>
                    </div>
                  </div>

                  {/* Assigned Work Orders List */}
                  {isExpanded && (
                    <div className="bg-[#F4F8FB] border border-[#DCE6EE] rounded-lg p-3 space-y-2">
                      {assignedWos.length === 0 ? (
                        <p className="text-xs text-slate-500 text-center py-2">
                          No work orders assigned to {tech.fullName} yet.
                        </p>
                      ) : (
                        assignedWos.map((wo) => {
                          const linkedReport = reports.find((r) => r.id === wo.reportId);
                          return (
                            <div
                              key={wo.id}
                              className="bg-white border border-[#DCE6EE] rounded-lg p-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                            >
                              <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                  <span className="font-mono font-bold text-[#071B2B]">
                                    {wo.id}
                                  </span>
                                  <span className="text-slate-400">·</span>
                                  <span className="font-mono text-[#0284C7]">{wo.reportId}</span>
                                </div>
                                {linkedReport && (
                                  <p className="text-[11px] text-slate-600 truncate mt-0.5">
                                    {linkedReport.address}
                                  </p>
                                )}
                              </div>

                              <div className="flex items-center gap-2 shrink-0">
                                <StatusBadge status={wo.status} />
                                {linkedReport && (
                                  <button
                                    type="button"
                                    onClick={() => setDetailReport(linkedReport)}
                                    className="px-2.5 py-1 rounded border border-[#DCE6EE] text-[11px] font-semibold text-[#071B2B] hover:border-[#00B4D8]"
                                  >
                                    Inspect
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  const AnalyticsPage = () => {
    const categoryData = useMemo(() => {
      return (Object.keys(CATEGORY_LABELS) as IssueCategory[]).map((cat) => ({
        name: CATEGORY_LABELS[cat].replace(' Leakage', '').replace(' Water', ''),
        count: reports.filter((r) => r.category === cat).length,
      }));
    }, [reports]);

    const priorityData = useMemo(
      () => [
        {
          name: 'High',
          value: reports.filter((r) => r.finalPriority === 'HIGH' && r.status !== 'RESOLVED').length,
          color: PRIORITY_COLORS.HIGH,
        },
        {
          name: 'Medium',
          value: reports.filter((r) => r.finalPriority === 'MEDIUM' && r.status !== 'RESOLVED').length,
          color: PRIORITY_COLORS.MEDIUM,
        },
        {
          name: 'Low',
          value: reports.filter((r) => r.finalPriority === 'LOW' && r.status !== 'RESOLVED').length,
          color: PRIORITY_COLORS.LOW,
        },
        {
          name: 'Resolved',
          value: reports.filter((r) => r.status === 'RESOLVED').length,
          color: PRIORITY_COLORS.RESOLVED,
        },
      ],
      [reports]
    );

    const wardData = useMemo(() => {
      return MUNICIPAL_AREAS.map((area) => ({
        ward: area.split(' ')[0],
        open: reports.filter((r) => r.area === area && r.status !== 'RESOLVED').length,
        resolved: reports.filter((r) => r.area === area && r.status === 'RESOLVED').length,
      }));
    }, [reports]);

    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white border border-[#DCE6EE] rounded-xl p-5">
            <h2 className="font-display text-base font-bold text-[#071B2B] mb-4">
              Reports by Water Loss Category
            </h2>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categoryData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#152D3C' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#152D3C' }} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#00B4D8" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-white border border-[#DCE6EE] rounded-xl p-5">
            <h2 className="font-display text-base font-bold text-[#071B2B] mb-4">
              Active Priority &amp; Resolution Mix
            </h2>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={priorityData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={90}
                    paddingAngle={3}
                  >
                    {priorityData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex flex-wrap justify-center gap-4 text-xs mt-2">
              {priorityData.map((p) => (
                <span key={p.name} className="inline-flex items-center gap-1.5 font-medium">
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: p.color }}
                  />
                  <span>
                    {p.name}: <strong className="font-mono">{p.value}</strong>
                  </span>
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="bg-white border border-[#DCE6EE] rounded-xl p-5">
          <h2 className="font-display text-base font-bold text-[#071B2B] mb-4">
            Municipal Ward Performance (Open vs Resolved)
          </h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={wardData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="ward" tick={{ fontSize: 11, fill: '#152D3C' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#152D3C' }} />
                <Tooltip />
                <Bar dataKey="open" name="Active Issues" fill="#F59E0B" radius={[4, 4, 0, 0]} />
                <Bar dataKey="resolved" name="Resolved" fill="#2563EB" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    );
  };

  return (
    <DashboardLayout
      title="Service Coordinator Operations Console"
      breadcrumb="AquaNova / Coordinator Control Center"
      navItems={COORDINATOR_NAV}
      primaryAction={
        <Link
          to="/coordinator/map"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#00B4D8] text-[#071B2B] text-xs font-bold hover:bg-[#00D6B5] whitespace-nowrap shrink-0"
        >
          <MapIcon className="w-3.5 h-3.5" />
          <span>Live Water Map</span>
        </Link>
      }
    >
      <Routes>
        <Route index element={<OverviewPage />} />
        <Route
          path="map"
          element={
            <CoordinatorLiveMap
              onViewDetails={setDetailReport}
              onChangePriority={setPriorityReport}
              onAssignTechnician={setAssignReport}
              onViewTimeline={setDetailReport}
            />
          }
        />
        <Route
          path="reports"
          element={
            <ReportManagementSection
              activePreset={kpiPreset}
              onPresetChange={setKpiPreset}
              onViewDetails={setDetailReport}
              onChangePriority={setPriorityReport}
              onDetectDuplicates={setDuplicateReport}
              onAssignTech={setAssignReport}
            />
          }
        />
        <Route path="duplicates" element={<DuplicatesExplorerPage />} />
        <Route path="technicians" element={<TechniciansPage />} />
        <Route path="analytics" element={<AnalyticsPage />} />
      </Routes>

      {/* Coordinator Action Modals */}
      <ReportDetailModal report={detailReport} onClose={() => setDetailReport(null)} />
      <PriorityManageModal report={priorityReport} onClose={() => setPriorityReport(null)} />
      <AssignTechnicianModal
        report={assignReport}
        onClose={() => setAssignReport(null)}
        onAddNewTechnician={openAddTechnician}
      />
      <DuplicateDetectModal report={duplicateReport} onClose={() => setDuplicateReport(null)} />
      <TechnicianFormModal
        open={techModalOpen}
        editingTechnician={editingTech}
        onClose={() => {
          setTechModalOpen(false);
          setEditingTech(null);
        }}
      />

      {/* Activate / Deactivate Confirmation Dialog */}
      {confirmToggleTech && (
        <div className="fixed inset-0 z-[9700] bg-[#071B2B]/65 flex items-center justify-center p-4">
          <div className="bg-white border border-[#DCE6EE] rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <h3 className="font-display text-lg font-bold text-[#071B2B]">
              {confirmToggleTech.active
                ? 'Deactivate Technician Account?'
                : 'Reactivate Technician Account?'}
            </h3>
            <p className="text-xs text-[#152D3C]/80 leading-relaxed">
              {confirmToggleTech.active
                ? `Deactivating ${confirmToggleTech.fullName} (${confirmToggleTech.id}) prevents them from signing in or receiving new work orders. Existing completed history remains preserved.`
                : `Reactivating ${confirmToggleTech.fullName} (${confirmToggleTech.id}) immediately restores sign-in access and eligibility for work order assignment.`}
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setConfirmToggleTech(null)}
                className="px-4 py-2 rounded-lg border border-[#DCE6EE] text-xs font-semibold text-[#152D3C]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={togglingTech}
                onClick={async () => {
                  setTogglingTech(true);
                  try {
                    await toggleTechnicianActive(confirmToggleTech.id);
                    setConfirmToggleTech(null);
                  } finally {
                    setTogglingTech(false);
                  }
                }}
                className={`px-4 py-2 rounded-lg text-white text-xs font-semibold disabled:opacity-60 ${
                  confirmToggleTech.active
                    ? 'bg-[#DC2626] hover:bg-[#B91C1C]'
                    : 'bg-[#16A34A] hover:bg-[#15803D]'
                }`}
              >
                {togglingTech
                  ? 'Updating...'
                  : confirmToggleTech.active
                    ? 'Confirm Deactivate'
                    : 'Confirm Activate'}
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};
