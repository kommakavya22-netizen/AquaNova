import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Columns2,
  FileText,
  Maximize2,
  Search,
  UserCheck,
  Wrench,
  X,
} from 'lucide-react';
import { useAquaNova } from '../../context/AquaNovaContext';
import {
  CATEGORY_LABELS,
  IssueStatus,
  RepairEvidence,
  WaterIssue,
  WorkOrder,
} from '../../types/aquanova';
import { PriorityBadge, ResilientImage, StatusBadge } from './StatusDisplay';

const WORKFLOW_STEPS: {
  key: IssueStatus;
  label: string;
  desc: string;
  icon: React.ReactNode;
}[] = [
  {
    key: 'SUBMITTED',
    label: 'Submitted',
    desc: 'Citizen report logged with coordinates',
    icon: <FileText className="w-4 h-4" />,
  },
  {
    key: 'UNDER_REVIEW',
    label: 'Under Review',
    desc: 'Coordinator verifying priority & duplicates',
    icon: <Clock className="w-4 h-4" />,
  },
  {
    key: 'ASSIGNED',
    label: 'Assigned',
    desc: 'Work order dispatched to field technician',
    icon: <UserCheck className="w-4 h-4" />,
  },
  {
    key: 'ACCEPTED',
    label: 'Accepted',
    desc: 'Technician confirmed work order receipt',
    icon: <ClipboardCheck className="w-4 h-4" />,
  },
  {
    key: 'INSPECTING',
    label: 'Inspecting',
    desc: 'On-site valve and leak diagnostics active',
    icon: <Search className="w-4 h-4" />,
  },
  {
    key: 'IN_PROGRESS',
    label: 'In Progress',
    desc: 'Pipeline repair & containment underway',
    icon: <Wrench className="w-4 h-4" />,
  },
  {
    key: 'RESOLVED',
    label: 'Resolved',
    desc: 'Water loss stopped & completion verified',
    icon: <CheckCircle2 className="w-4 h-4" />,
  },
];

interface LightboxPhoto {
  url: string;
  label: string;
  caption?: string;
  timestamp?: string;
}

export const ReportTimeline: React.FC<{
  report: WaterIssue;
  workOrder?: WorkOrder;
  viewerRole?: 'CITIZEN' | 'COORDINATOR' | 'PUBLIC';
  evidenceList?: RepairEvidence[];
}> = ({ report, workOrder, viewerRole = 'PUBLIC', evidenceList }) => {
  const { repairEvidence: contextEvidence } = useAquaNova();
  const repairEvidence = evidenceList ?? contextEvidence;
  const [lightboxPhoto, setLightboxPhoto] = useState<LightboxPhoto | null>(null);
  const [compareOpen, setCompareOpen] = useState(false);
  const [sliderPos, setSliderPos] = useState(50);

  const currentIndex = WORKFLOW_STEPS.findIndex((s) => s.key === report.status);

  const targetIssueId = report.canonicalReportId || report.id;
  const targetWoId = workOrder?.id || report.workOrderId;

  const beforeEvidences = useMemo(
    () =>
      repairEvidence.filter(
        (e) =>
          (targetWoId ? e.workOrderId === targetWoId : e.issueId === targetIssueId) &&
          e.evidenceType === 'BEFORE_REPAIR'
      ),
    [repairEvidence, targetWoId, targetIssueId]
  );

  const afterEvidences = useMemo(
    () =>
      repairEvidence.filter(
        (e) =>
          (targetWoId ? e.workOrderId === targetWoId : e.issueId === targetIssueId) &&
          e.evidenceType === 'AFTER_REPAIR'
      ),
    [repairEvidence, targetWoId, targetIssueId]
  );

  const primaryBeforeUrl =
    beforeEvidences[0]?.imageUrl || workOrder?.beforePhotoUrl || report.photoUrl || '';
  const primaryAfterUrl =
    afterEvidences[afterEvidences.length - 1]?.imageUrl || workOrder?.afterPhotoUrl || '';

  const completionDate =
    workOrder?.completionTimestamp || workOrder?.completedAt || report.updatedAt;
  const technicianName =
    workOrder?.technicianName || report.assignedTechnicianName || 'Assigned Field Crew';
  const combinedRepairNotes =
    workOrder?.resolutionNotes || workOrder?.repairNotes || 'Repair completed and verified.';

  const hasBeforeCheck = beforeEvidences.length > 0 || Boolean(workOrder?.beforePhotoUrl);
  const hasAfterCheck = afterEvidences.length > 0 || Boolean(workOrder?.afterPhotoUrl);
  const hasNotesCheck = Boolean(
    workOrder?.repairNotes?.trim() || workOrder?.resolutionNotes?.trim()
  );
  const hasTimestampCheck = Boolean(workOrder?.completionTimestamp || workOrder?.completedAt);
  const isEvidenceComplete =
    hasBeforeCheck && hasAfterCheck && hasNotesCheck && hasTimestampCheck;

  // Filter out internal coordinator priority override notes from citizen/public audit log
  const visibleHistory = useMemo(() => {
    const reversed = [...report.activityHistory].reverse();
    if (viewerRole === 'COORDINATOR') return reversed;
    return reversed.map((act) => {
      if (act.actionType === 'PRIORITY_UPDATED') {
        return {
          ...act,
          details: undefined,
        };
      }
      return act;
    });
  }, [report.activityHistory, viewerRole]);

  return (
    <div className="space-y-6">
      {/* Header Summary */}
      <div className="bg-white border border-[#DCE6EE] rounded-xl p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className="font-mono font-semibold text-[#071B2B]">{report.id}</span>
              <span aria-hidden="true">·</span>
              <span>{CATEGORY_LABELS[report.category]}</span>
              <span aria-hidden="true">·</span>
              <span>{report.area}</span>
              {report.reopenCount > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#DC2626] font-medium">
                    Reopened {report.reopenCount}x
                  </span>
                </>
              )}
            </div>
            <h2 className="font-display text-lg font-bold text-[#071B2B] mt-1">
              {report.address}
            </h2>
            <p className="text-sm text-[#152D3C]/80 mt-2 leading-relaxed">{report.description}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <PriorityBadge
              priority={report.finalPriority}
              resolved={report.status === 'RESOLVED'}
            />
            <StatusBadge status={report.status} />
          </div>
        </div>

        <div className="mt-4 pt-4 border-t border-[#EFF4F8] grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
          <div>
            <p className="text-slate-500">Observed</p>
            <p className="font-mono font-medium text-[#071B2B] mt-0.5">
              {report.observedDate} {report.observedTime}
            </p>
          </div>
          <div>
            <p className="text-slate-500">Assigned Technician</p>
            <p className="font-medium text-[#071B2B] mt-0.5">
              {report.assignedTechnicianName || 'Pending assignment'}
            </p>
          </div>
          <div>
            <p className="text-slate-500">Work Order</p>
            <p className="font-mono font-medium text-[#071B2B] mt-0.5">
              {report.workOrderId || 'Not issued'}
            </p>
          </div>
          <div>
            <p className="text-slate-500">Last Updated</p>
            <p className="font-mono font-medium text-[#071B2B] mt-0.5">
              {new Date(report.updatedAt).toLocaleString()}
            </p>
          </div>
        </div>

        {viewerRole === 'COORDINATOR' && report.coordinatorNotes && (
          <div className="mt-4 bg-[#F4F8FB] border border-[#DCE6EE] rounded-lg p-3 text-xs">
            <span className="font-semibold text-[#071B2B]">Coordinator Notes (Internal): </span>
            <span className="text-[#152D3C]/85">{report.coordinatorNotes}</span>
          </div>
        )}
      </div>

      {/* Visual Progress Stepper */}
      <div className="bg-white border border-[#DCE6EE] rounded-xl p-5">
        <div className="flex items-center justify-between mb-5">
          <h3 className="font-display text-base font-bold text-[#071B2B]">
            Repair Progress Timeline
          </h3>
          {workOrder && (
            <span className="font-mono text-xs font-semibold text-[#00B4D8]">
              Completion: {workOrder.progressPercent}%
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-7 gap-3">
          {WORKFLOW_STEPS.map((step, idx) => {
            const done = idx < currentIndex || (idx === currentIndex && report.status === 'RESOLVED');
            const active = idx === currentIndex && report.status !== 'RESOLVED';
            return (
              <div
                key={step.key}
                className={`p-3 rounded-lg border transition-colors ${
                  done
                    ? 'bg-[#2563EB]/8 border-[#2563EB]/30'
                    : active
                      ? 'bg-[#00B4D8]/12 border-[#00B4D8]'
                      : 'bg-[#F4F8FB] border-[#E4EDF4]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`w-7 h-7 rounded-md flex items-center justify-center ${
                      done
                        ? 'bg-[#2563EB] text-white'
                        : active
                          ? 'bg-[#00B4D8] text-[#071B2B]'
                          : 'bg-white text-slate-400 border border-[#DCE6EE]'
                    }`}
                  >
                    {step.icon}
                  </span>
                  <span className="font-mono text-[11px] text-slate-400">0{idx + 1}</span>
                </div>
                <p
                  className={`text-xs font-bold mt-2.5 ${
                    done || active ? 'text-[#071B2B]' : 'text-slate-500'
                  }`}
                >
                  {step.label}
                </p>
                <p className="text-[11px] text-slate-500 mt-1 leading-snug">{step.desc}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Role-Specific Repair Evidence Section */}
      {viewerRole === 'COORDINATOR' ? (
        /* COORDINATOR REPAIR EVIDENCE REVIEW */
        <div className="bg-white border border-[#DCE6EE] rounded-xl p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-base font-bold text-[#071B2B]">
                Coordinator Repair Evidence Review
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Audit technician before/after photographs, repair documentation, and resolution checks.
              </p>
            </div>
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold ${
                isEvidenceComplete
                  ? 'bg-[#16A34A]/10 text-[#15803D]'
                  : 'bg-[#F59E0B]/15 text-[#B45309]'
              }`}
            >
              {isEvidenceComplete ? (
                <CheckCircle2 className="w-3.5 h-3.5" />
              ) : (
                <AlertCircle className="w-3.5 h-3.5" />
              )}
              <span>
                Evidence Completion: {isEvidenceComplete ? 'Verified Complete' : 'Incomplete'}
              </span>
            </span>
          </div>

          {/* 4-Check Indicator */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
            {[
              { ok: hasBeforeCheck, label: `Before Photo (${beforeEvidences.length})` },
              { ok: hasAfterCheck, label: `After Photo (${afterEvidences.length})` },
              { ok: hasNotesCheck, label: 'Repair Notes' },
              { ok: hasTimestampCheck, label: 'Completion Time' },
            ].map((chk) => (
              <div
                key={chk.label}
                className={`p-2.5 rounded-lg border flex items-center gap-2 ${
                  chk.ok
                    ? 'bg-[#16A34A]/8 border-[#16A34A]/25 text-[#15803D]'
                    : 'bg-[#F4F8FB] border-[#DCE6EE] text-slate-500'
                }`}
              >
                {chk.ok ? (
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                ) : (
                  <Clock className="w-3.5 h-3.5 shrink-0" />
                )}
                <span className="font-semibold">{chk.label}</span>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Before Repair Column */}
            <div className="bg-[#F4F8FB] border border-[#DCE6EE] rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="font-display text-sm font-bold text-[#071B2B]">BEFORE REPAIR</h4>
                <span className="font-mono text-[11px] text-slate-500">
                  {beforeEvidences.length} tech photo(s)
                </span>
              </div>

              {report.photoUrl && (
                <button
                  type="button"
                  onClick={() =>
                    setLightboxPhoto({
                      url: report.photoUrl!,
                      label: 'Citizen Original Leakage Photo',
                      caption: report.address,
                      timestamp: report.submittedAt,
                    })
                  }
                  className="w-full text-left bg-white border border-[#DCE6EE] rounded-lg overflow-hidden hover:border-[#00B4D8] transition-colors group"
                >
                  <div className="relative">
                    <ResilientImage
                      src={report.photoUrl}
                      alt={`Citizen photo for ${report.id}`}
                      className="w-full h-40 object-cover"
                    />
                    <span className="absolute top-2 right-2 p-1.5 rounded bg-[#071B2B]/75 text-white opacity-90 group-hover:opacity-100">
                      <Maximize2 className="w-3.5 h-3.5" />
                    </span>
                  </div>
                  <div className="p-2.5 text-[11px]">
                    <p className="font-semibold text-[#071B2B]">Original Citizen Photo</p>
                    <p className="font-mono text-slate-500 mt-0.5">
                      {new Date(report.submittedAt).toLocaleString()}
                    </p>
                  </div>
                </button>
              )}

              {beforeEvidences.length > 0 ? (
                beforeEvidences.map((ev) => (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={() =>
                      setLightboxPhoto({
                        url: ev.imageUrl,
                        label: 'Technician Before-Repair Photo',
                        caption: ev.description,
                        timestamp: ev.uploadedAt,
                      })
                    }
                    className="w-full text-left bg-white border border-[#DCE6EE] rounded-lg overflow-hidden hover:border-[#00B4D8] transition-colors group"
                  >
                    <div className="relative">
                      <ResilientImage
                        src={ev.imageUrl}
                        alt={ev.description || 'Before repair inspection'}
                        className="w-full h-40 object-cover"
                      />
                      <span className="absolute top-2 right-2 p-1.5 rounded bg-[#071B2B]/75 text-white">
                        <Maximize2 className="w-3.5 h-3.5" />
                      </span>
                    </div>
                    <div className="p-2.5 text-[11px]">
                      <p className="font-semibold text-[#071B2B]">
                        {ev.description || 'Technician Inspection Photo'}
                      </p>
                      <p className="font-mono text-slate-500 mt-0.5">
                        {new Date(ev.uploadedAt).toLocaleString()}
                      </p>
                    </div>
                  </button>
                ))
              ) : (
                !report.photoUrl && (
                  <p className="text-xs text-slate-500 py-4 text-center">
                    No before-repair photographs uploaded yet.
                  </p>
                )
              )}
            </div>

            {/* After Repair Column */}
            <div className="bg-[#F4F8FB] border border-[#DCE6EE] rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="font-display text-sm font-bold text-[#2563EB]">AFTER REPAIR</h4>
                <span className="font-mono text-[11px] text-slate-500">
                  {afterEvidences.length} tech photo(s)
                </span>
              </div>

              {afterEvidences.length > 0 ? (
                afterEvidences.map((ev) => (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={() =>
                      setLightboxPhoto({
                        url: ev.imageUrl,
                        label: 'Technician After-Repair Evidence',
                        caption: ev.description,
                        timestamp: ev.uploadedAt,
                      })
                    }
                    className="w-full text-left bg-white border border-[#DCE6EE] rounded-lg overflow-hidden hover:border-[#2563EB] transition-colors"
                  >
                    <div className="relative">
                      <ResilientImage
                        src={ev.imageUrl}
                        alt={ev.description || 'After repair'}
                        className="w-full h-40 object-cover"
                      />
                      <span className="absolute top-2 right-2 p-1.5 rounded bg-[#071B2B]/75 text-white">
                        <Maximize2 className="w-3.5 h-3.5" />
                      </span>
                    </div>
                    <div className="p-2.5 text-[11px]">
                      <p className="font-semibold text-[#071B2B]">
                        {ev.description || 'Completed Repair Verification'}
                      </p>
                      <p className="font-mono text-slate-500 mt-0.5">
                        {new Date(ev.uploadedAt).toLocaleString()}
                      </p>
                    </div>
                  </button>
                ))
              ) : (
                <div className="bg-white border border-dashed border-[#DCE6EE] rounded-lg p-6 text-center">
                  <p className="text-xs text-slate-500">
                    Technician has not uploaded after-repair completion photos yet.
                  </p>
                </div>
              )}
            </div>
          </div>

          {workOrder && (
            <div className="bg-[#F4F8FB] border border-[#DCE6EE] rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <p className="text-slate-500">Inspection Notes</p>
                <p className="text-[#071B2B] font-medium mt-0.5">
                  {workOrder.inspectionNotes || '—'}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Repair Description</p>
                <p className="text-[#071B2B] font-medium mt-0.5">
                  {workOrder.repairNotes || '—'}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Materials / Parts Used</p>
                <p className="text-[#071B2B] font-medium mt-0.5">
                  {workOrder.materialsUsed || '—'}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Completion Timestamp</p>
                <p className="font-mono text-[#071B2B] font-medium mt-0.5">
                  {workOrder.completionTimestamp || workOrder.completedAt
                    ? new Date(
                        workOrder.completionTimestamp || workOrder.completedAt!
                      ).toLocaleString()
                    : 'Pending completion'}
                </p>
              </div>
              {workOrder.resolutionNotes && (
                <div className="sm:col-span-2">
                  <p className="text-slate-500">Completion Notes</p>
                  <p className="text-[#071B2B] font-medium mt-0.5">{workOrder.resolutionNotes}</p>
                </div>
              )}
            </div>
          )}
        </div>
      ) : (
        /* CITIZEN / PUBLIC TRANSPARENCY SECTION */
        <div className="bg-white border border-[#DCE6EE] rounded-xl p-5 space-y-5">
          {report.status !== 'RESOLVED' ? (
            <div className="space-y-4">
              <div>
                <h3 className="font-display text-base font-bold text-[#071B2B]">
                  Repair Verification – Before vs After
                </h3>
                <p className="text-sm text-[#152D3C]/80 mt-1.5 bg-[#F4F8FB] border border-[#DCE6EE] rounded-lg p-4">
                  Repair evidence will be available once the technician completes the work.
                </p>
              </div>
              {report.photoUrl && (
                <div>
                  <p className="text-xs font-semibold text-[#071B2B] mb-2">
                    Your Submitted Leakage Photograph
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      setLightboxPhoto({
                        url: report.photoUrl!,
                        label: 'Original Reported Leakage',
                        caption: report.address,
                        timestamp: report.submittedAt,
                      })
                    }
                    className="w-full max-w-md text-left rounded-lg overflow-hidden border border-[#DCE6EE] hover:border-[#00B4D8]"
                  >
                    <ResilientImage
                      src={report.photoUrl}
                      alt={`Submitted photo for ${report.id}`}
                      className="w-full h-44 object-cover"
                    />
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-display text-lg font-bold text-[#071B2B]">
                    Repair Verification – Before vs After
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Transparent visual verification of reported water wastage before and after
                    field repair.
                  </p>
                </div>

                {primaryBeforeUrl && primaryAfterUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      setSliderPos(50);
                      setCompareOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#071B2B] text-white text-xs font-semibold hover:bg-[#102C40]"
                  >
                    <Columns2 className="w-4 h-4 text-[#00D6B5]" />
                    <span>Interactive Compare View</span>
                  </button>
                )}
              </div>

              {/* Resolution Verification Summary Metadata */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 bg-[#F4F8FB] border border-[#DCE6EE] rounded-xl p-4 text-xs">
                <div>
                  <p className="text-slate-500">Report ID</p>
                  <p className="font-mono font-bold text-[#071B2B] mt-0.5">{report.id}</p>
                </div>
                <div>
                  <p className="text-slate-500">Work Order ID</p>
                  <p className="font-mono font-bold text-[#0284C7] mt-0.5">
                    {workOrder?.id || report.workOrderId || '—'}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">Technician Name</p>
                  <p className="font-semibold text-[#071B2B] mt-0.5">{technicianName}</p>
                </div>
                <div>
                  <p className="text-slate-500">Repair Completion Date</p>
                  <p className="font-mono font-medium text-[#071B2B] mt-0.5">
                    {new Date(completionDate).toLocaleString()}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">Resolution Status</p>
                  <div className="mt-0.5">
                    <StatusBadge status={report.status} />
                  </div>
                </div>
              </div>

              {/* Side-by-Side Before vs After Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {/* LEFT CARD: BEFORE REPAIR */}
                <div className="border border-[#DCE6EE] rounded-xl overflow-hidden bg-[#F4F8FB]/70 flex flex-col">
                  <div className="px-4 py-3 bg-[#071B2B] text-white flex items-center justify-between">
                    <span className="font-display text-xs font-bold tracking-wider">
                      BEFORE REPAIR
                    </span>
                    <span className="font-mono text-[11px] text-slate-300">
                      Observed {report.observedDate}
                    </span>
                  </div>

                  <div className="p-4 space-y-3 flex-1">
                    {report.photoUrl && (
                      <button
                        type="button"
                        onClick={() =>
                          setLightboxPhoto({
                            url: report.photoUrl!,
                            label: 'Before Repair — Original Citizen Photo',
                            caption: report.address,
                            timestamp: report.submittedAt,
                          })
                        }
                        className="w-full text-left bg-white border border-[#DCE6EE] rounded-lg overflow-hidden hover:border-[#00B4D8] transition-colors group"
                      >
                        <div className="relative">
                          <ResilientImage
                            src={report.photoUrl}
                            alt={`Original leakage photo for ${report.id}`}
                            className="w-full h-48 object-cover"
                          />
                          <span className="absolute top-2 right-2 p-1.5 rounded bg-[#071B2B]/75 text-white">
                            <Maximize2 className="w-3.5 h-3.5" />
                          </span>
                        </div>
                        <div className="p-3 text-xs">
                          <p className="font-semibold text-[#071B2B]">
                            Original Leakage Photograph
                          </p>
                          <p className="font-mono text-[11px] text-slate-500 mt-0.5">
                            Uploaded: {new Date(report.submittedAt).toLocaleString()}
                          </p>
                        </div>
                      </button>
                    )}

                    {beforeEvidences.map((ev) => (
                      <button
                        key={ev.id}
                        type="button"
                        onClick={() =>
                          setLightboxPhoto({
                            url: ev.imageUrl,
                            label: 'Before Repair — Technician Inspection Photo',
                            caption: ev.description,
                            timestamp: ev.uploadedAt,
                          })
                        }
                        className="w-full text-left bg-white border border-[#DCE6EE] rounded-lg overflow-hidden hover:border-[#00B4D8] transition-colors"
                      >
                        <div className="relative">
                          <ResilientImage
                            src={ev.imageUrl}
                            alt={ev.description || 'Technician inspection photograph'}
                            className="w-full h-48 object-cover"
                          />
                          <span className="absolute top-2 right-2 p-1.5 rounded bg-[#071B2B]/75 text-white">
                            <Maximize2 className="w-3.5 h-3.5" />
                          </span>
                        </div>
                        <div className="p-3 text-xs">
                          <p className="font-semibold text-[#071B2B]">
                            Technician Inspection Photograph
                          </p>
                          {ev.description && (
                            <p className="text-slate-600 mt-0.5">{ev.description}</p>
                          )}
                          <p className="font-mono text-[11px] text-slate-500 mt-0.5">
                            Uploaded: {new Date(ev.uploadedAt).toLocaleString()}
                          </p>
                        </div>
                      </button>
                    ))}

                    {!report.photoUrl && beforeEvidences.length === 0 && (
                      <div className="bg-white border border-[#DCE6EE] rounded-lg p-6 text-center text-xs text-slate-500">
                        No before-repair photograph attached.
                      </div>
                    )}
                  </div>
                </div>

                {/* RIGHT CARD: AFTER REPAIR */}
                <div className="border border-[#2563EB]/35 rounded-xl overflow-hidden bg-[#2563EB]/5 flex flex-col">
                  <div className="px-4 py-3 bg-[#2563EB] text-white flex items-center justify-between">
                    <span className="font-display text-xs font-bold tracking-wider">
                      AFTER REPAIR
                    </span>
                    <span className="font-mono text-[11px] text-blue-100">
                      Completed {new Date(completionDate).toLocaleDateString()}
                    </span>
                  </div>

                  <div className="p-4 space-y-3 flex-1">
                    {afterEvidences.length > 0 ? (
                      afterEvidences.map((ev) => (
                        <button
                          key={ev.id}
                          type="button"
                          onClick={() =>
                            setLightboxPhoto({
                              url: ev.imageUrl,
                              label: 'After Repair — Technician Completion Evidence',
                              caption: ev.description,
                              timestamp: ev.uploadedAt,
                            })
                          }
                          className="w-full text-left bg-white border border-[#DCE6EE] rounded-lg overflow-hidden hover:border-[#2563EB] transition-colors"
                        >
                          <div className="relative">
                            <ResilientImage
                              src={ev.imageUrl}
                              alt={ev.description || 'Completed repair photograph'}
                              className="w-full h-48 object-cover"
                            />
                            <span className="absolute top-2 right-2 p-1.5 rounded bg-[#071B2B]/75 text-white">
                              <Maximize2 className="w-3.5 h-3.5" />
                            </span>
                          </div>
                          <div className="p-3 text-xs">
                            <p className="font-semibold text-[#071B2B]">
                              Completed Repair Photograph
                            </p>
                            {ev.description && (
                              <p className="text-slate-600 mt-0.5">{ev.description}</p>
                            )}
                            <p className="font-mono text-[11px] text-slate-500 mt-0.5">
                              Uploaded: {new Date(ev.uploadedAt).toLocaleString()}
                            </p>
                          </div>
                        </button>
                      ))
                    ) : workOrder?.afterPhotoUrl ? (
                      <button
                        type="button"
                        onClick={() =>
                          setLightboxPhoto({
                            url: workOrder.afterPhotoUrl!,
                            label: 'After Repair — Technician Completion Evidence',
                            timestamp: completionDate,
                          })
                        }
                        className="w-full text-left bg-white border border-[#DCE6EE] rounded-lg overflow-hidden hover:border-[#2563EB]"
                      >
                        <ResilientImage
                          src={workOrder.afterPhotoUrl}
                          alt={`Completed repair for ${report.id}`}
                          className="w-full h-48 object-cover"
                        />
                        <div className="p-3 text-xs">
                          <p className="font-semibold text-[#071B2B]">
                            Technician Completion Evidence
                          </p>
                          <p className="font-mono text-[11px] text-slate-500 mt-0.5">
                            Uploaded: {new Date(completionDate).toLocaleString()}
                          </p>
                        </div>
                      </button>
                    ) : (
                      <div className="bg-white border border-[#DCE6EE] rounded-lg p-6 text-center text-xs text-slate-500">
                        Completion photograph pending sync.
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Repair Notes & Materials Summary */}
              <div className="bg-[#F4F8FB] border border-[#DCE6EE] rounded-xl p-4 space-y-2 text-xs">
                <p className="font-semibold text-[#071B2B]">Repair Notes</p>
                <p className="text-[#152D3C]/90 leading-relaxed">{combinedRepairNotes}</p>
                {workOrder?.materialsUsed && (
                  <p className="text-slate-600 pt-1">
                    <strong>Parts / Materials:</strong> {workOrder.materialsUsed}
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Audit Activity History */}
      <div className="bg-white border border-[#DCE6EE] rounded-xl p-5">
        <h3 className="font-display text-base font-bold text-[#071B2B] mb-4">
          Activity Audit Log
        </h3>
        <div className="space-y-3">
          {visibleHistory.map((act) => (
            <div
              key={act.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 py-2.5 border-b border-[#EFF4F8] last:border-none"
            >
              <div>
                <p className="text-sm font-medium text-[#071B2B]">{act.summary}</p>
                <p className="text-xs text-slate-500 mt-0.5">
                  {act.actorName} · {act.actorRole}
                  {act.details ? ` — ${act.details}` : ''}
                </p>
              </div>
              <span className="font-mono text-xs text-slate-500 shrink-0">
                {new Date(act.timestamp).toLocaleString()}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Fullscreen Lightbox Modal */}
      {lightboxPhoto && (
        <div
          className="fixed inset-0 z-[9900] bg-[#071B2B]/85 flex items-center justify-center p-4"
          onClick={() => setLightboxPhoto(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-3xl w-full overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 border-b border-[#DCE6EE] flex items-center justify-between">
              <div>
                <p className="font-display text-sm font-bold text-[#071B2B]">
                  {lightboxPhoto.label}
                </p>
                {lightboxPhoto.timestamp && (
                  <p className="font-mono text-[11px] text-slate-500">
                    {new Date(lightboxPhoto.timestamp).toLocaleString()}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setLightboxPhoto(null)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-[#F4F8FB]"
                aria-label="Close image preview"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="bg-[#071B2B] flex items-center justify-center max-h-[70vh]">
              <ResilientImage
                src={lightboxPhoto.url}
                alt={lightboxPhoto.label}
                className="max-h-[70vh] w-auto object-contain"
              />
            </div>
            {lightboxPhoto.caption && (
              <div className="px-5 py-3 text-xs text-[#152D3C] bg-[#F4F8FB]">
                {lightboxPhoto.caption}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Interactive Before vs After Slider Comparison Modal */}
      {compareOpen && primaryBeforeUrl && primaryAfterUrl && (
        <div
          className="fixed inset-0 z-[9900] bg-[#071B2B]/85 flex items-center justify-center p-4"
          onClick={() => setCompareOpen(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-3xl w-full overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-[#DCE6EE] flex items-center justify-between">
              <div>
                <p className="font-mono text-xs font-semibold text-[#00B4D8]">
                  {report.id} · {workOrder?.id || report.workOrderId}
                </p>
                <h3 className="font-display text-base font-bold text-[#071B2B]">
                  Visual Before vs After Comparison
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setCompareOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-[#F4F8FB]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="relative w-full h-72 sm:h-96 rounded-xl overflow-hidden border border-[#DCE6EE] select-none">
                <ResilientImage
                  src={primaryAfterUrl}
                  alt="After repair"
                  className="absolute inset-0 w-full h-full object-cover"
                />
                <div
                  className="absolute inset-0 overflow-hidden"
                  style={{ clipPath: `inset(0 ${100 - sliderPos}% 0 0)` }}
                >
                  <ResilientImage
                    src={primaryBeforeUrl}
                    alt="Before repair"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div
                  className="absolute top-0 bottom-0 w-0.5 bg-white shadow-lg pointer-events-none"
                  style={{ left: `${sliderPos}%` }}
                />
                <span className="absolute top-3 left-3 px-2.5 py-1 rounded bg-[#071B2B]/85 text-white text-[11px] font-bold">
                  BEFORE
                </span>
                <span className="absolute top-3 right-3 px-2.5 py-1 rounded bg-[#2563EB]/90 text-white text-[11px] font-bold">
                  AFTER
                </span>
              </div>

              <div className="flex items-center gap-3">
                <span className="text-xs font-semibold text-[#071B2B]">Before</span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={sliderPos}
                  onChange={(e) => setSliderPos(Number(e.target.value))}
                  className="flex-1 accent-[#00B4D8]"
                />
                <span className="text-xs font-semibold text-[#2563EB]">After</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
