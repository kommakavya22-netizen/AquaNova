import React, { useMemo, useState } from 'react';
import { Route, Routes, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Image as ImageIcon,
  LayoutDashboard,
  MapPin,
  Phone,
  Search,
  Trash2,
  Upload,
  Wrench,
} from 'lucide-react';
import { useAquaNova } from '../../context/AquaNovaContext';
import {
  CATEGORY_LABELS,
  EvidenceType,
  STATUS_LABELS,
  WorkOrder,
} from '../../types/aquanova';
import { DashboardLayout, NavItem } from '../../components/common/DashboardLayout';
import {
  PriorityBadge,
  ResilientImage,
  StatusBadge,
} from '../../components/common/StatusDisplay';
import { NearbyIssuesMap } from '../../components/maps/NearbyIssuesMap';

const TECH_NAV: NavItem[] = [
  { label: 'Field Overview', to: '/technician', icon: <LayoutDashboard className="w-4 h-4" /> },
  { label: 'My Work Orders', to: '/technician/orders', icon: <Wrench className="w-4 h-4" /> },
];

function toLocalDateTimeInput(iso?: string): string {
  const date = iso ? new Date(iso) : new Date();
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

const WorkOrderExecutionCard: React.FC<{
  wo: WorkOrder;
}> = ({ wo }) => {
  const {
    reports,
    repairEvidence,
    addRepairEvidence,
    removeRepairEvidence,
    advanceWorkOrder,
    addToast,
  } = useAquaNova();
  const report = reports.find((r) => r.id === wo.reportId);

  const [inspectionNotes, setInspectionNotes] = useState(wo.inspectionNotes || '');
  const [repairNotes, setRepairNotes] = useState(wo.repairNotes || '');
  const [materialsUsed, setMaterialsUsed] = useState(wo.materialsUsed || '');
  const [resolutionNotes, setResolutionNotes] = useState(wo.resolutionNotes || '');
  const [completionTimestamp, setCompletionTimestamp] = useState(
    toLocalDateTimeInput(wo.completionTimestamp || wo.completedAt)
  );
  const [progressPercent, setProgressPercent] = useState(wo.progressPercent || 0);
  const [beforeCaption, setBeforeCaption] = useState('');
  const [afterCaption, setAfterCaption] = useState('');
  const [uploadingBefore, setUploadingBefore] = useState(false);
  const [uploadingAfter, setUploadingAfter] = useState(false);
  const [savingAction, setSavingAction] = useState(false);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);

  const beforeEvidences = useMemo(
    () =>
      repairEvidence.filter(
        (e) => e.workOrderId === wo.id && e.evidenceType === 'BEFORE_REPAIR'
      ),
    [repairEvidence, wo.id]
  );

  const afterEvidences = useMemo(
    () =>
      repairEvidence.filter(
        (e) => e.workOrderId === wo.id && e.evidenceType === 'AFTER_REPAIR'
      ),
    [repairEvidence, wo.id]
  );

  if (!report) return null;

  const handleMultiPhotoUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    evidenceType: EvidenceType
  ) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const caption = evidenceType === 'BEFORE_REPAIR' ? beforeCaption : afterCaption;
    if (evidenceType === 'BEFORE_REPAIR') {
      setUploadingBefore(true);
    } else {
      setUploadingAfter(true);
    }

    try {
      for (const file of files) {
        if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
          addToast({
            type: 'error',
            title: `Unsupported file: ${file.name}`,
            message: 'Upload JPG, PNG, or WebP photographs.',
          });
          continue;
        }
        if (file.size > 5 * 1024 * 1024) {
          addToast({
            type: 'error',
            title: `File too large: ${file.name}`,
            message: 'Each photograph must be 5 MB or smaller.',
          });
          continue;
        }

        const created = await addRepairEvidence({
          workOrderId: wo.id,
          issueId: report.id,
          evidenceType,
          file,
          description: caption.trim() || file.name.replace(/\.[^/.]+$/, ''),
        });
        if (created) {
          setValidationErrors([]);
        }
      }
    } finally {
      if (evidenceType === 'BEFORE_REPAIR') {
        setUploadingBefore(false);
        setBeforeCaption('');
      } else {
        setUploadingAfter(false);
        setAfterCaption('');
      }
      e.target.value = '';
    }
  };

  const hasBeforePhoto = beforeEvidences.length > 0;
  const hasAfterPhoto = afterEvidences.length > 0;
  const hasRepairNotes = repairNotes.trim().length >= 5 && resolutionNotes.trim().length >= 5;
  const hasCompletionTimestamp = Boolean(completionTimestamp.trim());

  const handleAction = async (nextStatus: WorkOrder['status'], overrideProgress?: number) => {
    if (savingAction) return;
    setValidationErrors([]);

    if (nextStatus === 'RESOLVED') {
      const missing: string[] = [];
      if (!hasBeforePhoto) {
        missing.push('Upload at least one Before-Repair photograph.');
      }
      if (!hasAfterPhoto) {
        missing.push('Upload at least one After-Repair photograph.');
      }
      if (repairNotes.trim().length < 5) {
        missing.push('Enter Repair Description notes (at least 5 characters).');
      }
      if (resolutionNotes.trim().length < 5) {
        missing.push('Enter Completion Notes summarizing the verified repair.');
      }
      if (!hasCompletionTimestamp) {
        missing.push('Record the Completion Timestamp.');
      }
      if (missing.length > 0) {
        setValidationErrors(missing);
        return;
      }
    }

    const isoCompletion =
      nextStatus === 'RESOLVED'
        ? new Date(completionTimestamp || Date.now()).toISOString()
        : undefined;

    setSavingAction(true);
    try {
      await advanceWorkOrder(wo.id, {
        nextStatus,
        progressPercent:
          overrideProgress !== undefined
            ? overrideProgress
            : nextStatus === 'RESOLVED'
              ? 100
              : progressPercent,
        inspectionNotes,
        repairNotes,
        materialsUsed: materialsUsed.trim() || undefined,
        resolutionNotes,
        completionTimestamp: isoCompletion,
        beforePhotoUrl: beforeEvidences[0]?.imageUrl,
        afterPhotoUrl: afterEvidences[afterEvidences.length - 1]?.imageUrl,
      });
    } finally {
      setSavingAction(false);
    }
  };

  const isOverdue =
    wo.status !== 'RESOLVED' &&
    wo.targetCompletionDate < new Date().toISOString().slice(0, 10);

  return (
    <div className="bg-white border border-[#DCE6EE] rounded-2xl overflow-hidden">
      {/* Header */}
      <div className="p-5 border-b border-[#DCE6EE] flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#F4F8FB]/60">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span className="font-mono font-bold text-[#071B2B]">{wo.id}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono font-semibold text-[#0284C7]">Issue {wo.reportId}</span>
            <span aria-hidden="true">·</span>
            <span className={`font-mono ${isOverdue ? 'text-[#DC2626] font-bold' : ''}`}>
              Target: {wo.targetCompletionDate}
              {isOverdue ? ' (Overdue)' : ''}
            </span>
          </div>
          <h3 className="font-display text-lg font-bold text-[#071B2B] mt-1">
            {CATEGORY_LABELS[report.category]} — {report.address}
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <PriorityBadge
            priority={report.finalPriority}
            resolved={wo.status === 'RESOLVED'}
          />
          <StatusBadge status={wo.status} />
        </div>
      </div>

      {/* Body */}
      <div className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Details + Map */}
        <div className="lg:col-span-5 space-y-4">
          <div>
            <p className="text-xs font-semibold text-[#071B2B] mb-1">Incident Description</p>
            <p className="text-sm text-[#152D3C]/85 leading-relaxed">{report.description}</p>
          </div>

          <div className="bg-[#F4F8FB] border border-[#DCE6EE] rounded-xl p-3.5 text-xs space-y-1.5">
            <p className="font-semibold text-[#071B2B]">Reporter &amp; Location Details</p>
            <p className="text-[#152D3C]">
              Reporter: <strong>{report.reporterName}</strong>
            </p>
            <p className="text-[#152D3C] flex items-center gap-1.5 font-mono">
              <Phone className="w-3.5 h-3.5 text-[#00B4D8]" />
              <span>{report.reporterPhone}</span>
            </p>
            <p className="text-[#152D3C] flex items-center gap-1.5 font-mono">
              <MapPin className="w-3.5 h-3.5 text-[#00B4D8]" />
              <span>
                {report.area} ({report.latitude.toFixed(5)}, {report.longitude.toFixed(5)})
              </span>
            </p>
          </div>

          <div>
            <p className="text-xs font-semibold text-[#071B2B] mb-2">Site Map Location</p>
            <NearbyIssuesMap reports={[report]} heightClass="h-48" />
          </div>

          {report.photoUrl && (
            <div>
              <p className="text-xs font-semibold text-[#071B2B] mb-2">
                Citizen Submitted Photograph
              </p>
              <ResilientImage
                src={report.photoUrl}
                alt={`Citizen photo for ${report.id}`}
                className="w-full h-40 object-cover rounded-lg border border-[#DCE6EE]"
              />
            </div>
          )}
        </div>

        {/* Right Interactive Workflow Execution & Repair Evidence */}
        <div className="lg:col-span-7 space-y-5">
          {/* Workflow Stepper Indicator */}
          <div className="grid grid-cols-5 gap-1.5 text-center">
            {(['ASSIGNED', 'ACCEPTED', 'INSPECTING', 'IN_PROGRESS', 'RESOLVED'] as WorkOrder['status'][]).map(
              (st, idx) => {
                const order = ['ASSIGNED', 'ACCEPTED', 'INSPECTING', 'IN_PROGRESS', 'RESOLVED'];
                const currentIdx = order.indexOf(wo.status);
                const passed = idx < currentIdx || (idx === currentIdx && wo.status === 'RESOLVED');
                const active = idx === currentIdx && wo.status !== 'RESOLVED';
                return (
                  <div
                    key={st}
                    className={`py-2 px-1 rounded-lg border text-[11px] font-semibold ${
                      passed
                        ? 'bg-[#2563EB]/10 border-[#2563EB]/30 text-[#2563EB]'
                        : active
                          ? 'bg-[#00B4D8]/15 border-[#00B4D8] text-[#071B2B]'
                          : 'bg-[#F4F8FB] border-[#DCE6EE] text-slate-400'
                    }`}
                  >
                    {STATUS_LABELS[st]}
                  </div>
                );
              }
            )}
          </div>

          {wo.status === 'ASSIGNED' && (
            <div className="bg-[#00B4D8]/10 border border-[#00B4D8]/40 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-sm font-bold text-[#071B2B]">
                  New Work Order Awaiting Acceptance
                </p>
                <p className="text-xs text-[#152D3C]/80 mt-0.5">
                  Accept this assignment to confirm dispatch and unlock repair evidence uploads.
                </p>
              </div>
              <button
                type="button"
                disabled={savingAction}
                onClick={() => void handleAction('ACCEPTED', 15)}
                className="px-4 py-2.5 rounded-lg bg-[#071B2B] text-white text-xs font-semibold hover:bg-[#102C40] whitespace-nowrap shrink-0 disabled:opacity-60"
              >
                Accept Assignment
              </button>
            </div>
          )}

          {wo.status !== 'ASSIGNED' && wo.status !== 'RESOLVED' && (
            <div className="space-y-4">
              {/* Dedicated Repair Evidence Section: Before & After */}
              <div className="border border-[#DCE6EE] rounded-xl p-4 space-y-4 bg-[#F4F8FB]/50">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="font-display text-sm font-bold text-[#071B2B]">
                      Repair Evidence — Before &amp; After Photographs
                    </h4>
                    <p className="text-xs text-slate-500">
                      Associated with Work Order <span className="font-mono font-semibold">{wo.id}</span>
                    </p>
                  </div>
                  {wo.status === 'ACCEPTED' && (
                    <button
                      type="button"
                      disabled={savingAction}
                      onClick={() => void handleAction('INSPECTING', 30)}
                      className="px-3 py-1.5 rounded-lg bg-[#00B4D8] text-[#071B2B] text-xs font-bold hover:bg-[#00D6B5] disabled:opacity-60"
                    >
                      Start On-Site Inspection
                    </button>
                  )}
                </div>

                {/* A. BEFORE REPAIR PHOTO */}
                <div className="bg-white border border-[#DCE6EE] rounded-xl p-3.5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#071B2B]">
                      A. BEFORE REPAIR PHOTO(S) *
                    </span>
                    <span
                      className={`font-mono text-[11px] font-semibold ${
                        hasBeforePhoto ? 'text-[#16A34A]' : 'text-[#F59E0B]'
                      }`}
                    >
                      {beforeEvidences.length} uploaded
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                    <input
                      type="text"
                      value={beforeCaption}
                      onChange={(e) => setBeforeCaption(e.target.value)}
                      placeholder="Optional photo description (e.g. Valve leak before clamp)..."
                      className="sm:col-span-7 px-3 py-2 rounded-lg border border-[#DCE6EE] text-xs"
                    />
                    <label className="sm:col-span-5 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-[#00B4D8] bg-[#00B4D8]/10 text-xs font-semibold text-[#071B2B] cursor-pointer hover:bg-[#00B4D8]/20">
                      <Camera className="w-3.5 h-3.5 text-[#0284C7]" />
                      <span>{uploadingBefore ? 'Uploading...' : 'Upload Before Photo(s)'}</span>
                      <input
                        type="file"
                        multiple
                        disabled={uploadingBefore}
                        accept="image/jpeg,image/png,image/webp"
                        onChange={(e) => void handleMultiPhotoUpload(e, 'BEFORE_REPAIR')}
                        className="sr-only"
                      />
                    </label>
                  </div>

                  {beforeEvidences.length === 0 ? (
                    <div className="p-4 rounded-lg border border-dashed border-[#DCE6EE] bg-[#F4F8FB] text-center">
                      <ImageIcon className="w-5 h-5 text-slate-400 mx-auto mb-1" />
                      <p className="text-xs text-slate-500">
                        No before-repair technician photos uploaded yet. Capture site condition before starting work.
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {beforeEvidences.map((ev) => (
                        <div
                          key={ev.id}
                          className="border border-[#DCE6EE] rounded-lg overflow-hidden bg-[#F4F8FB]"
                        >
                          <ResilientImage
                            src={ev.imageUrl}
                            alt={ev.description || `Before repair ${ev.workOrderId}`}
                            className="w-full h-32 object-cover"
                          />
                          <div className="p-2.5 flex items-start justify-between gap-2 text-[11px]">
                            <div className="min-w-0">
                              <p className="font-semibold text-[#071B2B] truncate">
                                {ev.description || 'Before-repair inspection'}
                              </p>
                              <p className="font-mono text-slate-500 mt-0.5">
                                {new Date(ev.uploadedAt).toLocaleString()}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => removeRepairEvidence(ev.id)}
                              className="p-1 text-[#DC2626] hover:bg-[#DC2626]/10 rounded shrink-0"
                              title="Remove photo"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* B. AFTER REPAIR PHOTO */}
                <div className="bg-white border border-[#DCE6EE] rounded-xl p-3.5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#071B2B]">
                      B. AFTER REPAIR PHOTO(S) *
                    </span>
                    <span
                      className={`font-mono text-[11px] font-semibold ${
                        hasAfterPhoto ? 'text-[#16A34A]' : 'text-[#F59E0B]'
                      }`}
                    >
                      {afterEvidences.length} uploaded
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                    <input
                      type="text"
                      value={afterCaption}
                      onChange={(e) => setAfterCaption(e.target.value)}
                      placeholder="Optional photo description (e.g. Dry trench & sealed clamp)..."
                      className="sm:col-span-7 px-3 py-2 rounded-lg border border-[#DCE6EE] text-xs"
                    />
                    <label className="sm:col-span-5 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-[#2563EB] bg-[#2563EB]/10 text-xs font-semibold text-[#1E40AF] cursor-pointer hover:bg-[#2563EB]/15">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{uploadingAfter ? 'Uploading...' : 'Upload After Photo(s)'}</span>
                      <input
                        type="file"
                        multiple
                        disabled={uploadingAfter}
                        accept="image/jpeg,image/png,image/webp"
                        onChange={(e) => void handleMultiPhotoUpload(e, 'AFTER_REPAIR')}
                        className="sr-only"
                      />
                    </label>
                  </div>

                  {afterEvidences.length === 0 ? (
                    <div className="p-4 rounded-lg border border-dashed border-[#DCE6EE] bg-[#F4F8FB] text-center">
                      <ImageIcon className="w-5 h-5 text-slate-400 mx-auto mb-1" />
                      <p className="text-xs text-slate-500">
                        No after-repair completion photos uploaded yet. Required before marking Resolved.
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {afterEvidences.map((ev) => (
                        <div
                          key={ev.id}
                          className="border border-[#DCE6EE] rounded-lg overflow-hidden bg-[#F4F8FB]"
                        >
                          <ResilientImage
                            src={ev.imageUrl}
                            alt={ev.description || `After repair ${ev.workOrderId}`}
                            className="w-full h-32 object-cover"
                          />
                          <div className="p-2.5 flex items-start justify-between gap-2 text-[11px]">
                            <div className="min-w-0">
                              <p className="font-semibold text-[#071B2B] truncate">
                                {ev.description || 'Completed repair verification'}
                              </p>
                              <p className="font-mono text-slate-500 mt-0.5">
                                {new Date(ev.uploadedAt).toLocaleString()}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => removeRepairEvidence(ev.id)}
                              className="p-1 text-[#DC2626] hover:bg-[#DC2626]/10 rounded shrink-0"
                              title="Remove photo"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Inspection, Repair Details, Materials & Completion Timestamp */}
              <div className="border border-[#DCE6EE] rounded-xl p-4 space-y-3.5">
                <div className="flex items-center justify-between">
                  <h4 className="font-display text-sm font-bold text-[#071B2B]">
                    Repair Documentation &amp; Progress
                  </h4>
                  <span className="font-mono text-xs font-bold text-[#00B4D8]">
                    {progressPercent}%
                  </span>
                </div>

                <input
                  type="range"
                  min={10}
                  max={95}
                  step={5}
                  value={progressPercent}
                  onChange={(e) => setProgressPercent(Number(e.target.value))}
                  className="w-full accent-[#00B4D8]"
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#071B2B] mb-1">
                      Inspection Notes
                    </label>
                    <textarea
                      rows={2}
                      value={inspectionNotes}
                      onChange={(e) => setInspectionNotes(e.target.value)}
                      placeholder="Valve condition, pipe diameter, pressure reading..."
                      className="w-full px-3 py-2 rounded-lg border border-[#DCE6EE] text-xs focus:outline-none focus:ring-2 focus:ring-[#00B4D8]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#071B2B] mb-1">
                      Repair Description *
                    </label>
                    <textarea
                      rows={2}
                      value={repairNotes}
                      onChange={(e) => {
                        setRepairNotes(e.target.value);
                        setValidationErrors([]);
                      }}
                      placeholder="Describe repair procedure performed, clamp/seal installed..."
                      className="w-full px-3 py-2 rounded-lg border border-[#DCE6EE] text-xs focus:outline-none focus:ring-2 focus:ring-[#00B4D8]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#071B2B] mb-1">
                      Materials or Parts Used (Optional)
                    </label>
                    <input
                      type="text"
                      value={materialsUsed}
                      onChange={(e) => setMaterialsUsed(e.target.value)}
                      placeholder="e.g. 150mm stainless repair sleeve, EPDM gasket"
                      className="w-full px-3 py-2 rounded-lg border border-[#DCE6EE] text-xs focus:outline-none focus:ring-2 focus:ring-[#00B4D8]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#071B2B] mb-1">
                      Completion Timestamp *
                    </label>
                    <input
                      type="datetime-local"
                      value={completionTimestamp}
                      onChange={(e) => {
                        setCompletionTimestamp(e.target.value);
                        setValidationErrors([]);
                      }}
                      className="w-full px-3 py-2 rounded-lg border border-[#DCE6EE] text-xs font-mono focus:outline-none focus:ring-2 focus:ring-[#00B4D8]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#071B2B] mb-1">
                    Completion Notes *
                  </label>
                  <textarea
                    rows={2}
                    value={resolutionNotes}
                    onChange={(e) => {
                      setResolutionNotes(e.target.value);
                      setValidationErrors([]);
                    }}
                    placeholder="Confirm zero visible leakage, pressure verified, and site surface restored..."
                    className="w-full px-3 py-2 rounded-lg border border-[#DCE6EE] text-xs focus:outline-none focus:ring-2 focus:ring-[#00B4D8]"
                  />
                </div>

                <button
                  type="button"
                  disabled={savingAction}
                  onClick={() =>
                    void handleAction('IN_PROGRESS', Math.max(40, progressPercent))
                  }
                  className="px-3.5 py-2 rounded-lg border border-[#071B2B] text-[#071B2B] text-xs font-semibold hover:bg-[#F4F8FB] disabled:opacity-60"
                >
                  {savingAction ? 'Saving...' : 'Save & Update Repair Progress'}
                </button>
              </div>

              {/* Resolution Validation Checklist & Final Submit */}
              <div className="border border-[#DCE6EE] rounded-xl p-4 space-y-3 bg-[#F4F8FB]/70">
                <h4 className="font-display text-sm font-bold text-[#071B2B]">
                  Resolution Verification Checklist (All 4 Required)
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  {[
                    {
                      ok: hasBeforePhoto,
                      label: `Before-repair photo (${beforeEvidences.length})`,
                    },
                    {
                      ok: hasAfterPhoto,
                      label: `After-repair photo (${afterEvidences.length})`,
                    },
                    {
                      ok: hasRepairNotes,
                      label: 'Repair & completion notes entered',
                    },
                    {
                      ok: hasCompletionTimestamp,
                      label: 'Completion timestamp recorded',
                    },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className={`flex items-center gap-2 px-3 py-2 rounded-lg border ${
                        item.ok
                          ? 'bg-[#16A34A]/8 border-[#16A34A]/30 text-[#15803D]'
                          : 'bg-white border-[#DCE6EE] text-slate-600'
                      }`}
                    >
                      {item.ok ? (
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      ) : (
                        <AlertCircle className="w-3.5 h-3.5 text-[#F59E0B] shrink-0" />
                      )}
                      <span className="font-medium">{item.label}</span>
                    </div>
                  ))}
                </div>

                {validationErrors.length > 0 && (
                  <div className="bg-[#DC2626]/10 border border-[#DC2626]/30 rounded-lg p-3 space-y-1">
                    <p className="text-xs font-bold text-[#DC2626]">
                      Cannot mark work order as RESOLVED yet:
                    </p>
                    <ul className="text-xs text-[#DC2626] space-y-0.5 list-disc pl-4">
                      {validationErrors.map((err, i) => (
                        <li key={i}>{err}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <button
                  type="button"
                  disabled={savingAction || uploadingBefore || uploadingAfter}
                  onClick={() => void handleAction('RESOLVED', 100)}
                  className="w-full py-2.5 px-4 rounded-lg bg-[#2563EB] text-white text-xs font-bold hover:bg-[#1D4ED8] transition-colors flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>
                    {savingAction
                      ? 'Submitting Repair...'
                      : 'Submit Evidence & Mark Work Order Resolved'}
                  </span>
                </button>
              </div>
            </div>
          )}

          {wo.status === 'RESOLVED' && (
            <div className="bg-[#2563EB]/8 border border-[#2563EB]/25 rounded-xl p-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-bold text-[#2563EB] flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" />
                  Work Order Completed &amp; Evidence Verified
                </span>
                {(wo.completionTimestamp || wo.completedAt) && (
                  <span className="font-mono text-xs text-slate-600">
                    {new Date(wo.completionTimestamp || wo.completedAt!).toLocaleString()}
                  </span>
                )}
              </div>

              {(wo.repairNotes || wo.resolutionNotes || wo.materialsUsed) && (
                <div className="bg-white border border-[#DCE6EE] rounded-lg p-3 text-xs space-y-1.5">
                  {wo.repairNotes && (
                    <p className="text-[#152D3C]">
                      <strong>Repair Description:</strong> {wo.repairNotes}
                    </p>
                  )}
                  {wo.materialsUsed && (
                    <p className="text-[#152D3C]">
                      <strong>Materials Used:</strong> {wo.materialsUsed}
                    </p>
                  )}
                  {wo.resolutionNotes && (
                    <p className="text-[#152D3C]">
                      <strong>Completion Notes:</strong> {wo.resolutionNotes}
                    </p>
                  )}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <p className="text-[11px] font-bold text-[#071B2B] mb-1.5">
                    Before Repair ({beforeEvidences.length})
                  </p>
                  {beforeEvidences.length > 0 ? (
                    <div className="space-y-2">
                      {beforeEvidences.map((ev) => (
                        <div key={ev.id} className="bg-white border border-[#DCE6EE] rounded-lg overflow-hidden">
                          <ResilientImage
                            src={ev.imageUrl}
                            alt={ev.description || 'Before repair'}
                            className="w-full h-32 object-cover"
                          />
                          <p className="px-2.5 py-1.5 font-mono text-[10px] text-slate-500">
                            {new Date(ev.uploadedAt).toLocaleString()}
                          </p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    wo.beforePhotoUrl && (
                      <ResilientImage
                        src={wo.beforePhotoUrl}
                        alt={`Before repair for ${wo.id}`}
                        className="w-full h-32 object-cover rounded-lg border border-[#DCE6EE]"
                      />
                    )
                  )}
                </div>

                <div>
                  <p className="text-[11px] font-bold text-[#2563EB] mb-1.5">
                    After Repair ({afterEvidences.length})
                  </p>
                  {afterEvidences.length > 0 ? (
                    <div className="space-y-2">
                      {afterEvidences.map((ev) => (
                        <div key={ev.id} className="bg-white border border-[#DCE6EE] rounded-lg overflow-hidden">
                          <ResilientImage
                            src={ev.imageUrl}
                            alt={ev.description || 'After repair'}
                            className="w-full h-32 object-cover"
                          />
                          <p className="px-2.5 py-1.5 font-mono text-[10px] text-slate-500">
                            {new Date(ev.uploadedAt).toLocaleString()}
                          </p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    wo.afterPhotoUrl && (
                      <ResilientImage
                        src={wo.afterPhotoUrl}
                        alt={`After repair for ${wo.id}`}
                        className="w-full h-32 object-cover rounded-lg border border-[#DCE6EE]"
                      />
                    )
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export const TechnicianDashboard: React.FC = () => {
  const { currentUser, technicians, workOrders } = useAquaNova();
  const navigate = useNavigate();

  // Strict role isolation: resolve logged-in technician profile
  const techProfile = useMemo(
    () => technicians.find((t) => t.userId === currentUser?.id),
    [technicians, currentUser]
  );

  const myWorkOrders = useMemo(() => {
    if (!techProfile) return [];
    return workOrders.filter((w) => w.technicianId === techProfile.id);
  }, [workOrders, techProfile]);

  const [statusFilter, setStatusFilter] = useState<'ALL' | WorkOrder['status']>('ALL');
  const [search, setSearch] = useState('');

  const counts = useMemo(() => {
    const assigned = myWorkOrders.length;
    const pendingAcceptance = myWorkOrders.filter((w) => w.status === 'ASSIGNED').length;
    const accepted = myWorkOrders.filter((w) => w.status === 'ACCEPTED').length;
    const inProgress = myWorkOrders.filter(
      (w) => w.status === 'INSPECTING' || w.status === 'IN_PROGRESS'
    ).length;
    const completed = myWorkOrders.filter((w) => w.status === 'RESOLVED').length;
    return { assigned, pendingAcceptance, accepted, inProgress, completed };
  }, [myWorkOrders]);

  const filteredOrders = useMemo(() => {
    return myWorkOrders
      .filter((w) => (statusFilter === 'ALL' ? true : w.status === statusFilter))
      .filter((w) => {
        if (!search.trim()) return true;
        const q = search.toLowerCase();
        return (
          w.id.toLowerCase().includes(q) ||
          w.reportId.toLowerCase().includes(q)
        );
      });
  }, [myWorkOrders, statusFilter, search]);

  const OverviewView = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {[
          { label: 'Assigned Jobs', value: counts.assigned, filter: 'ALL' as const, color: 'text-[#071B2B]' },
          { label: 'Pending Acceptance', value: counts.pendingAcceptance, filter: 'ASSIGNED' as const, color: 'text-[#F59E0B]' },
          { label: 'Accepted Jobs', value: counts.accepted, filter: 'ACCEPTED' as const, color: 'text-[#00B4D8]' },
          { label: 'In Progress', value: counts.inProgress, filter: 'IN_PROGRESS' as const, color: 'text-[#0F766E]' },
          { label: 'Completed Jobs', value: counts.completed, filter: 'RESOLVED' as const, color: 'text-[#2563EB]' },
        ].map((card) => (
          <button
            key={card.label}
            type="button"
            onClick={() => {
              setStatusFilter(card.filter);
              navigate('/technician/orders');
            }}
            className="text-left bg-white border border-[#DCE6EE] rounded-xl p-4 hover:border-[#00B4D8] transition-colors"
          >
            <p className="text-xs text-slate-500">{card.label}</p>
            <p className={`font-mono text-2xl font-bold mt-1.5 tabular-nums ${card.color}`}>
              {card.value}
            </p>
          </button>
        ))}
      </div>

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-[#071B2B]">
            Active Field Work Orders
          </h2>
          <button
            type="button"
            onClick={() => navigate('/technician/orders')}
            className="text-xs font-semibold text-[#00B4D8] hover:underline"
          >
            View All Work Orders
          </button>
        </div>

        {myWorkOrders.filter((w) => w.status !== 'RESOLVED').length === 0 ? (
          <div className="bg-white border border-[#DCE6EE] rounded-xl p-10 text-center">
            <ClipboardCheck className="w-8 h-8 text-[#16A34A] mx-auto mb-2" />
            <p className="text-sm font-semibold text-[#071B2B]">
              No active work orders pending
            </p>
            <p className="text-xs text-slate-500 mt-1">
              New assignments from your Service Coordinator will appear here.
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            {myWorkOrders
              .filter((w) => w.status !== 'RESOLVED')
              .map((wo) => (
                <WorkOrderExecutionCard key={wo.id} wo={wo} />
              ))}
          </div>
        )}
      </div>
    </div>
  );

  const OrdersView = () => (
    <div className="space-y-5">
      <div className="bg-white border border-[#DCE6EE] rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search Work Order ID or Report ID..."
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-[#DCE6EE] text-xs"
          />
        </div>
        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#F4F8FB] rounded-lg border border-[#DCE6EE]">
          {(
            [
              ['ALL', 'All'],
              ['ASSIGNED', 'Pending'],
              ['ACCEPTED', 'Accepted'],
              ['INSPECTING', 'Inspecting'],
              ['IN_PROGRESS', 'In Progress'],
              ['RESOLVED', 'Completed'],
            ] as ['ALL' | WorkOrder['status'], string][]
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setStatusFilter(key)}
              className={`px-2.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap ${
                statusFilter === key ? 'bg-[#071B2B] text-white' : 'text-[#152D3C]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {filteredOrders.length === 0 ? (
        <div className="bg-white border border-[#DCE6EE] rounded-xl p-10 text-center">
          <Clock className="w-7 h-7 text-slate-400 mx-auto mb-2" />
          <p className="text-sm font-semibold text-[#071B2B]">No work orders match this filter</p>
        </div>
      ) : (
        <div className="space-y-5">
          {filteredOrders.map((wo) => (
            <WorkOrderExecutionCard key={wo.id} wo={wo} />
          ))}
        </div>
      )}
    </div>
  );

  return (
    <DashboardLayout
      title="Field Technician Workspace"
      breadcrumb={`AquaNova / Field Operations · ${techProfile?.area || 'District Crew'}`}
      navItems={TECH_NAV}
    >
      <Routes>
        <Route index element={<OverviewView />} />
        <Route path="orders" element={<OrdersView />} />
      </Routes>
    </DashboardLayout>
  );
};
