import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  GitMerge,
  Link2,
  Phone,
  ShieldAlert,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import { useAquaNova } from '../../context/AquaNovaContext';
import {
  CATEGORY_LABELS,
  DuplicateCandidate,
  MUNICIPAL_AREAS,
  PriorityLevel,
  STATUS_LABELS,
  TechnicianAvailability,
  TechnicianProfile,
  WaterIssue,
} from '../../types/aquanova';
import { findDuplicateCandidates } from '../../utils/priorityEngine';
import { waterIssueService } from '../../services/waterIssueService';
import { PriorityBadge, StatusBadge } from '../common/StatusDisplay';
import { ReportTimeline } from '../common/ReportTimeline';

/* 1. Report Detail & Timeline Modal */
export const ReportDetailModal: React.FC<{
  report: WaterIssue | null;
  onClose: () => void;
}> = ({ report, onClose }) => {
  const { workOrders } = useAquaNova();
  if (!report) return null;
  const wo = report.workOrderId
    ? workOrders.find((w) => w.id === report.workOrderId)
    : undefined;

  return (
    <div className="fixed inset-0 z-[9500] bg-[#071B2B]/60 flex items-center justify-center p-4">
      <div className="bg-[#F4F8FB] border border-[#DCE6EE] rounded-2xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
        <div className="bg-white px-6 py-4 border-b border-[#DCE6EE] flex items-center justify-between">
          <div>
            <p className="font-mono text-xs font-semibold text-[#00B4D8]">{report.id}</p>
            <h3 className="font-display text-lg font-bold text-[#071B2B]">
              Full Report &amp; Repair Timeline
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-500 hover:bg-[#F4F8FB]"
            aria-label="Close details"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-6 overflow-y-auto">
          <ReportTimeline report={report} workOrder={wo} viewerRole="COORDINATOR" />
        </div>
      </div>
    </div>
  );
};

/* 2. Priority Management & Override Modal */
export const PriorityManageModal: React.FC<{
  report: WaterIssue | null;
  onClose: () => void;
}> = ({ report, onClose }) => {
  const { updateReportPriority } = useAquaNova();
  const [selectedPriority, setSelectedPriority] = useState<PriorityLevel>(
    report?.finalPriority || 'MEDIUM'
  );
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  React.useEffect(() => {
    if (report) {
      setSelectedPriority(report.finalPriority);
      setReason(report.priorityOverrideReason || '');
      setError('');
    }
  }, [report]);

  if (!report) return null;

  const isOverride = selectedPriority !== report.suggestedPriority;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    if (isOverride && reason.trim().length < 6) {
      setError('A written justification is required when overriding the suggested priority.');
      return;
    }
    setSubmitting(true);
    try {
      const ok = await updateReportPriority(report.id, selectedPriority, reason);
      if (ok) {
        onClose();
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[9500] bg-[#071B2B]/60 flex items-center justify-center p-4">
      <div className="bg-white border border-[#DCE6EE] rounded-2xl max-w-lg w-full overflow-hidden shadow-2xl">
        <div className="px-6 py-4 border-b border-[#DCE6EE] flex items-center justify-between">
          <div>
            <p className="font-mono text-xs text-slate-500">{report.id}</p>
            <h3 className="font-display text-lg font-bold text-[#071B2B]">
              Coordinator Priority Decision
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-500 hover:bg-[#F4F8FB]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-6 space-y-5">
          {/* Advisory Recommendation Box */}
          <div className="bg-[#F4F8FB] border border-[#DCE6EE] rounded-xl p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#071B2B]">
                System Suggested Priority
              </span>
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs text-slate-500">
                  Score {report.suggestedPriorityScore}/100
                </span>
                <PriorityBadge priority={report.suggestedPriority} />
              </div>
            </div>
            <ul className="space-y-1 text-xs text-[#152D3C]/80 pt-1">
              {report.suggestedPriorityReasons.map((r, i) => (
                <li key={i}>· {r}</li>
              ))}
            </ul>
          </div>

          {/* Coordinator Final Priority Selection */}
          <div>
            <label className="block text-xs font-semibold text-[#071B2B] mb-2">
              Set Final Priority (Coordinator Only)
            </label>
            <div className="grid grid-cols-3 gap-2.5">
              {(['HIGH', 'MEDIUM', 'LOW'] as PriorityLevel[]).map((lvl) => {
                const active = selectedPriority === lvl;
                const borderMap: Record<PriorityLevel, string> = {
                  HIGH: active
                    ? 'border-[#DC2626] bg-[#DC2626]/10 text-[#DC2626]'
                    : 'border-[#DCE6EE] text-[#152D3C]',
                  MEDIUM: active
                    ? 'border-[#F59E0B] bg-[#F59E0B]/12 text-[#B45309]'
                    : 'border-[#DCE6EE] text-[#152D3C]',
                  LOW: active
                    ? 'border-[#16A34A] bg-[#16A34A]/10 text-[#15803D]'
                    : 'border-[#DCE6EE] text-[#152D3C]',
                };
                return (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => {
                      setSelectedPriority(lvl);
                      setError('');
                    }}
                    className={`py-2.5 px-3 rounded-lg border text-xs font-bold transition-colors ${borderMap[lvl]}`}
                  >
                    {lvl}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#071B2B] mb-1.5">
              {isOverride
                ? 'Override Justification * (Required when differing from suggestion)'
                : 'Coordinator Priority Notes (Optional)'}
            </label>
            <textarea
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder={
                isOverride
                  ? 'Explain why you are overriding the suggested priority...'
                  : 'Optional note for audit trail...'
              }
              className="w-full px-3.5 py-2 rounded-lg border border-[#DCE6EE] text-sm focus:outline-none focus:ring-2 focus:ring-[#00B4D8]"
            />
            {error && <p className="text-xs text-[#DC2626] mt-1">{error}</p>}
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-[#DCE6EE] text-xs font-semibold text-[#152D3C]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 rounded-lg bg-[#071B2B] text-white text-xs font-semibold hover:bg-[#102C40] disabled:opacity-60"
            >
              {submitting ? 'Saving...' : 'Confirm Final Priority'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

/* 3. Technician Assignment / Reassignment Modal */
export const AssignTechnicianModal: React.FC<{
  report: WaterIssue | null;
  onClose: () => void;
  onAddNewTechnician?: () => void;
}> = ({ report, onClose, onAddNewTechnician }) => {
  const { technicians, workOrders, assignTechnician } = useAquaNova();
  const defaultDate = new Date(Date.now() + 2 * 86400 * 1000).toISOString().slice(0, 10);

  const activeTechnicians = useMemo(
    () => technicians.filter((t) => t.active),
    [technicians]
  );

  const [selectedTechId, setSelectedTechId] = useState(
    report?.assignedTechnicianId || activeTechnicians[0]?.id || ''
  );
  const [targetDate, setTargetDate] = useState(defaultDate);
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  React.useEffect(() => {
    if (report) {
      const assignedActive = activeTechnicians.find((t) => t.id === report.assignedTechnicianId);
      setSelectedTechId(assignedActive?.id || activeTechnicians[0]?.id || '');
      setTargetDate(defaultDate);
      setNote('');
      setError('');
    }
  }, [report, activeTechnicians]);

  if (!report) return null;

  const existingWo = report.workOrderId
    ? workOrders.find((w) => w.id === report.workOrderId)
    : undefined;

  const handleAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError('');
    const chosen = technicians.find((t) => t.id === selectedTechId);
    if (!chosen) {
      setError('Select an active field technician to proceed.');
      return;
    }
    if (!chosen.active) {
      setError('Inactive technician accounts cannot receive new work order assignments.');
      return;
    }
    if (!targetDate) {
      setError('Target completion date is required.');
      return;
    }
    setSubmitting(true);
    try {
      const ok = await assignTechnician(report.id, selectedTechId, targetDate, note);
      if (ok) {
        onClose();
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[9500] bg-[#071B2B]/60 flex items-center justify-center p-4">
      <div className="bg-white border border-[#DCE6EE] rounded-2xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
        <div className="px-6 py-4 border-b border-[#DCE6EE] flex items-center justify-between">
          <div>
            <p className="font-mono text-xs text-[#00B4D8]">{report.id}</p>
            <h3 className="font-display text-lg font-bold text-[#071B2B]">
              {report.assignedTechnicianId ? 'Reassign Technician' : 'Assign Field Technician'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-500 hover:bg-[#F4F8FB]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleAssign} className="p-6 overflow-y-auto space-y-5">
          <div className="bg-[#F4F8FB] border border-[#DCE6EE] rounded-xl p-4 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div>
              <p className="font-semibold text-[#071B2B]">{report.address}</p>
              <p className="text-slate-500 mt-0.5">
                {CATEGORY_LABELS[report.category]} · {report.area}
              </p>
            </div>
            <PriorityBadge
              priority={report.finalPriority}
              resolved={report.status === 'RESOLVED'}
            />
          </div>

          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <label className="block text-xs font-semibold text-[#071B2B]">
                Select Field Technician ({activeTechnicians.length} active)
              </label>
              {onAddNewTechnician && (
                <button
                  type="button"
                  onClick={onAddNewTechnician}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#00B4D8] hover:text-[#0284C7]"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>+ Add Technician</span>
                </button>
              )}
            </div>

            {/* Dropdown selector + visual workload cards */}
            <select
              value={selectedTechId}
              onChange={(e) => {
                setSelectedTechId(e.target.value);
                setError('');
              }}
              className="w-full mb-3 px-3.5 py-2.5 rounded-lg border border-[#DCE6EE] text-xs font-medium bg-white focus:outline-none focus:ring-2 focus:ring-[#00B4D8]"
            >
              <option value="">Choose an active technician...</option>
              {technicians.map((tech) => {
                const activeJobs = workOrders.filter(
                  (w) => w.technicianId === tech.id && w.status !== 'RESOLVED'
                ).length;
                return (
                  <option key={tech.id} value={tech.id} disabled={!tech.active}>
                    {tech.fullName} ({tech.area} · {tech.availability} · Active {activeJobs}/
                    {tech.maxConcurrentJobs}){!tech.active ? ' [INACTIVE]' : ''}
                  </option>
                );
              })}
            </select>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-60 overflow-y-auto pr-0.5">
              {technicians.map((tech) => {
                const activeJobs = workOrders.filter(
                  (w) => w.technicianId === tech.id && w.status !== 'RESOLVED'
                ).length;
                const totalJobs = workOrders.filter((w) => w.technicianId === tech.id).length;
                const selected = selectedTechId === tech.id;

                return (
                  <button
                    key={tech.id}
                    type="button"
                    disabled={!tech.active}
                    onClick={() => {
                      setSelectedTechId(tech.id);
                      setError('');
                    }}
                    className={`text-left p-3.5 rounded-xl border transition-colors ${
                      !tech.active
                        ? 'border-[#DCE6EE] bg-slate-50 opacity-60 cursor-not-allowed'
                        : selected
                          ? 'border-[#00B4D8] bg-[#00B4D8]/8 ring-2 ring-[#00B4D8]/20'
                          : 'border-[#DCE6EE] hover:border-[#00B4D8]/60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-sm font-bold text-[#071B2B] truncate">
                        {tech.fullName}
                      </span>
                      <span
                        className={`text-[11px] font-semibold px-2 py-0.5 rounded shrink-0 ${
                          !tech.active
                            ? 'bg-slate-200 text-slate-600'
                            : tech.availability === 'AVAILABLE'
                              ? 'bg-[#16A34A]/10 text-[#15803D]'
                              : tech.availability === 'BUSY'
                                ? 'bg-[#F59E0B]/15 text-[#B45309]'
                                : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        {!tech.active ? 'INACTIVE' : tech.availability}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1 truncate">{tech.specialty}</p>
                    <div className="mt-2.5 flex items-center justify-between text-[11px] text-[#152D3C]">
                      <span>{tech.area}</span>
                      <span className="font-mono font-semibold">
                        Active: {activeJobs}/{tech.maxConcurrentJobs} · Total: {totalJobs}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1 flex items-center gap-1 font-mono">
                      <Phone className="w-3 h-3" />
                      <span>{tech.phone}</span>
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#071B2B] mb-1.5">
                Target Completion Date *
              </label>
              <input
                type="date"
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                required
                className="w-full px-3.5 py-2 rounded-lg border border-[#DCE6EE] text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#071B2B] mb-1.5">
                Dispatch Instructions
              </label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Valve key required, coordinate with school..."
                className="w-full px-3.5 py-2 rounded-lg border border-[#DCE6EE] text-sm"
              />
            </div>
          </div>

          {error && (
            <p className="text-xs font-semibold text-[#DC2626] bg-[#DC2626]/10 border border-[#DC2626]/25 rounded-lg p-2.5">
              {error}
            </p>
          )}

          {existingWo && existingWo.assignmentHistory.length > 0 && (
            <div className="bg-[#F4F8FB] border border-[#DCE6EE] rounded-xl p-3.5">
              <p className="text-xs font-semibold text-[#071B2B] mb-2">
                Assignment History ({existingWo.id})
              </p>
              <div className="space-y-1.5 text-xs text-slate-600">
                {existingWo.assignmentHistory.map((h) => (
                  <div key={h.id} className="flex justify-between gap-2">
                    <span>
                      Assigned to <strong>{h.technicianName}</strong> by {h.assignedBy}
                    </span>
                    <span className="font-mono text-[11px]">
                      {new Date(h.assignedAt).toLocaleDateString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-[#DCE6EE] text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#071B2B] text-white text-xs font-semibold hover:bg-[#102C40] disabled:opacity-60"
            >
              <UserCheck className="w-4 h-4" />
              <span>
                {submitting
                  ? 'Assigning...'
                  : existingWo
                    ? 'Confirm Reassignment'
                    : 'Create Work Order & Assign'}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

/* 4. Duplicate Detection & Comparison Modal */
export const DuplicateDetectModal: React.FC<{
  report: WaterIssue | null;
  onClose: () => void;
}> = ({ report, onClose }) => {
  const { reports, linkDuplicateReport } = useAquaNova();
  const [compareId, setCompareId] = useState<string | null>(null);
  const [candidates, setCandidates] = useState<DuplicateCandidate[]>([]);
  const [loadingCandidates, setLoadingCandidates] = useState(false);
  const [linkingId, setLinkingId] = useState<string | null>(null);

  useEffect(() => {
    if (!report) {
      setCandidates([]);
      setCompareId(null);
      return;
    }
    let cancelled = false;
    setLoadingCandidates(true);
    waterIssueService
      .detectDuplicates(report.id)
      .then((list) => {
        if (!cancelled) setCandidates(list);
      })
      .catch(() => {
        if (!cancelled) setCandidates(findDuplicateCandidates(report, reports));
      })
      .finally(() => {
        if (!cancelled) setLoadingCandidates(false);
      });
    return () => {
      cancelled = true;
    };
  }, [report, reports]);

  if (!report) return null;

  const comparedReport = compareId
    ? candidates.find((c) => c.candidateReport.id === compareId)?.candidateReport ||
      reports.find((r) => r.id === compareId) ||
      null
    : null;

  return (
    <div className="fixed inset-0 z-[9500] bg-[#071B2B]/60 flex items-center justify-center p-4">
      <div className="bg-white border border-[#DCE6EE] rounded-2xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
        <div className="px-6 py-4 border-b border-[#DCE6EE] flex items-center justify-between">
          <div>
            <p className="font-mono text-xs text-[#F59E0B] font-semibold">
              Duplicate Detection · {report.id}
            </p>
            <h3 className="font-display text-lg font-bold text-[#071B2B]">
              Compare &amp; Link Potential Duplicate Reports
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-500 hover:bg-[#F4F8FB]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-5">
          {/* Subject Report Summary */}
          <div className="bg-[#F4F8FB] border border-[#DCE6EE] rounded-xl p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs text-slate-500">
                <span className="font-mono font-bold text-[#071B2B]">{report.id}</span>
                <span className="mx-1.5">·</span>
                <span>{CATEGORY_LABELS[report.category]}</span>
                <span className="mx-1.5">·</span>
                <span>{report.address}</span>
              </div>
              <StatusBadge status={report.status} />
            </div>
            <p className="text-sm text-[#152D3C] mt-2">{report.description}</p>
            {report.isDuplicate && report.canonicalReportId && (
              <p className="text-xs font-semibold text-[#0284C7] mt-2">
                Already linked as duplicate of canonical report {report.canonicalReportId}.
              </p>
            )}
          </div>

          {comparedReport && (
            <div className="border border-[#00B4D8] rounded-xl p-4 bg-[#00B4D8]/5">
              <div className="flex items-center justify-between mb-3">
                <h4 className="font-display text-sm font-bold text-[#071B2B]">
                  Side-by-Side Comparison: {report.id} vs {comparedReport.id}
                </h4>
                <button
                  type="button"
                  onClick={() => setCompareId(null)}
                  className="text-xs text-slate-500 hover:text-[#071B2B]"
                >
                  Close Comparison
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                {[report, comparedReport].map((item) => (
                  <div key={item.id} className="bg-white border border-[#DCE6EE] rounded-lg p-3 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-bold text-[#071B2B]">{item.id}</span>
                      <StatusBadge status={item.status} />
                    </div>
                    <p className="font-semibold text-[#152D3C]">{item.address}</p>
                    <p className="text-slate-600">{item.description}</p>
                    <p className="font-mono text-[11px] text-slate-500">
                      Reporter: {item.reporterName} · {item.latitude}, {item.longitude}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Candidate List */}
          {loadingCandidates ? (
            <div className="p-8 text-center bg-[#F4F8FB] rounded-xl border border-[#DCE6EE]">
              <p className="text-sm font-semibold text-[#071B2B]">
                Scanning nearby reports for potential duplicates...
              </p>
            </div>
          ) : candidates.length === 0 ? (
            <div className="p-8 text-center bg-[#F4F8FB] rounded-xl border border-[#DCE6EE]">
              <p className="text-sm font-semibold text-[#071B2B]">
                No matching open duplicates detected nearby
              </p>
              <p className="text-xs text-slate-500 mt-1">
                No unresolved reports share a matching category, keywords, and proximity within 1.5 km.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {candidates.map(({ candidateReport, similarityPercent, distanceMeters, matchReasons }) => (
                <div
                  key={candidateReport.id}
                  className="border border-[#DCE6EE] rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-mono font-bold text-[#071B2B]">
                        {candidateReport.id}
                      </span>
                      <span className="font-mono font-semibold text-[#DC2626] bg-[#DC2626]/10 px-2 py-0.5 rounded">
                        {similarityPercent}% Match
                      </span>
                      <span className="font-mono text-slate-600">
                        {distanceMeters}m away
                      </span>
                      <StatusBadge status={candidateReport.status} />
                    </div>
                    <p className="text-sm font-semibold text-[#071B2B]">
                      {CATEGORY_LABELS[candidateReport.category]} — {candidateReport.address}
                    </p>
                    <p className="text-xs text-[#152D3C]/80">{candidateReport.description}</p>
                    <p className="text-[11px] text-slate-500">
                      Signals: {matchReasons.join(' · ')} · Submitted{' '}
                      {new Date(candidateReport.submittedAt).toLocaleDateString()}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setCompareId(candidateReport.id)}
                      className="px-3 py-2 rounded-lg border border-[#DCE6EE] text-xs font-semibold text-[#071B2B] hover:bg-[#F4F8FB]"
                    >
                      Compare Reports
                    </button>
                    <button
                      type="button"
                      disabled={linkingId !== null}
                      onClick={async () => {
                        setLinkingId(candidateReport.id);
                        try {
                          const ok = await linkDuplicateReport(report.id, candidateReport.id);
                          if (ok) onClose();
                        } finally {
                          setLinkingId(null);
                        }
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#071B2B] text-white text-xs font-semibold hover:bg-[#102C40] disabled:opacity-60"
                    >
                      <GitMerge className="w-3.5 h-3.5" />
                      <span>
                        {linkingId === candidateReport.id
                          ? 'Linking...'
                          : `Mark Duplicate & Link to ${candidateReport.id}`}
                      </span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <p className="text-xs text-slate-500 flex items-center gap-1.5">
            <Link2 className="w-3.5 h-3.5 text-[#00B4D8]" />
            <span>
              Policy: Duplicate reports are never deleted. Both original citizen records remain
              preserved while repair updates follow the canonical WaterIssue.
            </span>
          </p>
        </div>
      </div>
    </div>
  );
};

const SPECIALIZATION_PRESETS = [
  'Mainline & Valve Repair',
  'Public Tap & Meter Replacement',
  'Water Tank & Booster Overflow Control',
  'Pipeline Trenching & Containment',
  'Hydrant & Service Lateral Diagnostics',
];

/* 5. Add / Edit Field Technician Modal */
export const TechnicianFormModal: React.FC<{
  open: boolean;
  editingTechnician: TechnicianProfile | null;
  onClose: () => void;
}> = ({ open, editingTechnician, onClose }) => {
  const { createTechnician, updateTechnician } = useAquaNova();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [assignedArea, setAssignedArea] = useState<string>(MUNICIPAL_AREAS[0]);
  const [specialization, setSpecialization] = useState(SPECIALIZATION_PRESETS[0]);
  const [availabilityStatus, setAvailabilityStatus] =
    useState<TechnicianAvailability>('AVAILABLE');
  const [active, setActive] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  React.useEffect(() => {
    if (!open) return;
    if (editingTechnician) {
      setName(editingTechnician.name || editingTechnician.fullName);
      setEmail(editingTechnician.email);
      setPhone(editingTechnician.phone);
      setPassword('');
      setAssignedArea(editingTechnician.assignedArea || editingTechnician.area);
      setSpecialization(editingTechnician.specialization || editingTechnician.specialty);
      setAvailabilityStatus(
        editingTechnician.availabilityStatus || editingTechnician.availability
      );
      setActive(editingTechnician.active);
    } else {
      setName('');
      setEmail('');
      setPhone('');
      setPassword('');
      setAssignedArea(MUNICIPAL_AREAS[0]);
      setSpecialization(SPECIALIZATION_PRESETS[0]);
      setAvailabilityStatus('AVAILABLE');
      setActive(true);
    }
    setError('');
  }, [open, editingTechnician]);

  if (!open) return null;

  const isEdit = Boolean(editingTechnician);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError('');

    if (name.trim().length < 2) {
      setError('Technician full name is required (at least 2 characters).');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (phone.trim().length < 7) {
      setError('Please enter a valid contact phone number.');
      return;
    }
    if (!isEdit && password.length < 6) {
      setError('Password must be at least 6 characters for new technician accounts.');
      return;
    }
    if (isEdit && password.length > 0 && password.length < 6) {
      setError('New password must be at least 6 characters (or leave blank to keep current).');
      return;
    }
    if (!assignedArea) {
      setError('Assigned area is required.');
      return;
    }
    if (specialization.trim().length < 3) {
      setError('Specialization is required.');
      return;
    }

    setSubmitting(true);
    try {
      if (isEdit && editingTechnician) {
        const res = await updateTechnician(editingTechnician.id, {
          name,
          email,
          phone,
          password: password || undefined,
          assignedArea,
          specialization,
          availabilityStatus,
          active,
        });
        if (!res.ok) {
          setError(res.error || 'Could not update technician.');
          return;
        }
        onClose();
      } else {
        const res = await createTechnician({
          name,
          email,
          phone,
          password,
          assignedArea,
          specialization,
          availabilityStatus,
        });
        if (!res.ok) {
          setError(res.error || 'Could not create technician.');
          return;
        }
        onClose();
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[9600] bg-[#071B2B]/65 flex items-center justify-center p-4">
      <div className="bg-white border border-[#DCE6EE] rounded-2xl max-w-xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
        <div className="px-6 py-4 border-b border-[#DCE6EE] flex items-center justify-between">
          <div>
            <p className="font-mono text-xs font-semibold text-[#00B4D8]">
              {isEdit ? editingTechnician?.id : 'NEW FIELD TECHNICIAN'}
            </p>
            <h3 className="font-display text-lg font-bold text-[#071B2B]">
              {isEdit ? 'Edit Technician Account' : 'Add Field Technician'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-500 hover:bg-[#F4F8FB]"
            aria-label="Close technician modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#071B2B] mb-1.5">
                Technician Full Name *
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Priya Nair"
                required
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#DCE6EE] text-sm focus:outline-none focus:ring-2 focus:ring-[#00B4D8]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#071B2B] mb-1.5">
                Email Address *
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="priya.nair@aquanova.org"
                required
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#DCE6EE] text-sm focus:outline-none focus:ring-2 focus:ring-[#00B4D8]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#071B2B] mb-1.5">
                Phone Number *
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+1 (206) 555-0192"
                required
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#DCE6EE] text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#00B4D8]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#071B2B] mb-1.5">
                {isEdit ? 'New Password (Optional)' : 'Password *'}
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={isEdit ? 'Leave blank to keep current' : 'Minimum 6 characters'}
                required={!isEdit}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#DCE6EE] text-sm focus:outline-none focus:ring-2 focus:ring-[#00B4D8]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#071B2B] mb-1.5">
                Assigned Area *
              </label>
              <select
                value={assignedArea}
                onChange={(e) => setAssignedArea(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#DCE6EE] text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#00B4D8]"
              >
                {MUNICIPAL_AREAS.map((area) => (
                  <option key={area} value={area}>
                    {area}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#071B2B] mb-1.5">
                Specialization *
              </label>
              <input
                type="text"
                list="aquanova-tech-specialties"
                value={specialization}
                onChange={(e) => setSpecialization(e.target.value)}
                placeholder="e.g. Mainline & Valve Repair"
                required
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#DCE6EE] text-sm focus:outline-none focus:ring-2 focus:ring-[#00B4D8]"
              />
              <datalist id="aquanova-tech-specialties">
                {SPECIALIZATION_PRESETS.map((s) => (
                  <option key={s} value={s} />
                ))}
              </datalist>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#071B2B] mb-1.5">
                Availability Status *
              </label>
              <select
                value={availabilityStatus}
                onChange={(e) =>
                  setAvailabilityStatus(e.target.value as TechnicianAvailability)
                }
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#DCE6EE] text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#00B4D8]"
              >
                <option value="AVAILABLE">Available</option>
                <option value="BUSY">Busy</option>
                <option value="OFF_DUTY">Off Duty</option>
              </select>
            </div>
          </div>

          {isEdit && (
            <label className="flex items-center gap-2.5 p-3 rounded-lg bg-[#F4F8FB] border border-[#DCE6EE] text-xs font-medium text-[#071B2B] cursor-pointer">
              <input
                type="checkbox"
                checked={active}
                onChange={(e) => setActive(e.target.checked)}
                className="rounded border-slate-300 accent-[#00B4D8]"
              />
              <span>
                Account Active (allow technician sign-in and new work order assignments)
              </span>
            </label>
          )}

          {error && (
            <p className="text-xs font-semibold text-[#DC2626] bg-[#DC2626]/10 border border-[#DC2626]/25 rounded-lg p-3">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#EFF4F8]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-[#DCE6EE] text-xs font-semibold text-[#152D3C] hover:bg-[#F4F8FB]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#071B2B] text-white text-xs font-semibold hover:bg-[#102C40] disabled:opacity-60"
            >
              <UserPlus className="w-4 h-4" />
              <span>{submitting ? 'Saving...' : 'Save Technician'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
