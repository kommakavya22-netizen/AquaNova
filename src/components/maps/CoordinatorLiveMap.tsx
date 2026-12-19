
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import {
  Maximize2,
  Minimize2,
  Minus,
  Plus,
  RotateCcw,
  Search,
} from 'lucide-react';
import {
  CATEGORY_LABELS,
  IssueCategory,
  MUNICIPAL_AREAS,
  PRIORITY_COLORS,
  STATUS_LABELS,
  WaterIssue,
} from '../../types/aquanova';
import { useAquaNova } from '../../context/AquaNovaContext';

type QuickSegment =
  | 'ALL'
  | 'HIGH'
  | 'MEDIUM'
  | 'LOW'
  | 'UNASSIGNED'
  | 'ASSIGNED'
  | 'IN_PROGRESS'
  | 'RESOLVED';

interface CoordinatorLiveMapProps {
  onViewDetails: (report: WaterIssue) => void;
  onChangePriority: (report: WaterIssue) => void;
  onAssignTechnician: (report: WaterIssue) => void;
  onViewTimeline: (report: WaterIssue) => void;
}

export const CoordinatorLiveMap: React.FC<CoordinatorLiveMapProps> = ({
  onViewDetails,
  onChangePriority,
  onAssignTechnician,
  onViewTimeline,
}) => {
  const { reports, technicians } = useAquaNova();

  const [quickSegment, setQuickSegment] = useState<QuickSegment>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<IssueCategory | 'ALL'>('ALL');
  const [areaFilter, setAreaFilter] = useState<string>('ALL');
  const [techFilter, setTechFilter] = useState<string>('ALL');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [locationQuery, setLocationQuery] = useState('');
  const [isFullscreen, setIsFullscreen] = useState(false);

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  const callbacksRef = useRef({
    onViewDetails,
    onChangePriority,
    onAssignTechnician,
    onViewTimeline,
  });

  callbacksRef.current = {
    onViewDetails,
    onChangePriority,
    onAssignTechnician,
    onViewTimeline,
  };

  const filteredReports = useMemo(() => {
    return reports.filter((r) => {
      if (quickSegment === 'HIGH' && (r.finalPriority !== 'HIGH' || r.status === 'RESOLVED')) {
        return false;
      }

      if (
        quickSegment === 'MEDIUM' &&
        (r.finalPriority !== 'MEDIUM' || r.status === 'RESOLVED')
      ) {
        return false;
      }

      if (quickSegment === 'LOW' && (r.finalPriority !== 'LOW' || r.status === 'RESOLVED')) {
        return false;
      }

      if (quickSegment === 'UNASSIGNED' && (r.assignedTechnicianId || r.status === 'RESOLVED')) {
        return false;
      }

      if (quickSegment === 'ASSIGNED' && r.status !== 'ASSIGNED') return false;

      if (
        quickSegment === 'IN_PROGRESS' &&
        !['ACCEPTED', 'INSPECTING', 'IN_PROGRESS'].includes(r.status)
      ) {
        return false;
      }

      if (quickSegment === 'RESOLVED' && r.status !== 'RESOLVED') return false;

      if (categoryFilter !== 'ALL' && r.category !== categoryFilter) return false;
      if (areaFilter !== 'ALL' && r.area !== areaFilter) return false;
      if (techFilter !== 'ALL' && r.assignedTechnicianId !== techFilter) return false;

      const subDate = r.submittedAt.slice(0, 10);

      if (dateFrom && subDate < dateFrom) return false;
      if (dateTo && subDate > dateTo) return false;

      if (locationQuery.trim()) {
        const q = locationQuery.toLowerCase();

        const hit =
          r.address.toLowerCase().includes(q) ||
          r.area.toLowerCase().includes(q) ||
          r.id.toLowerCase().includes(q);

        if (!hit) return false;
      }

      return true;
    });
  }, [
    reports,
    quickSegment,
    categoryFilter,
    areaFilter,
    techFilter,
    dateFrom,
    dateTo,
    locationQuery,
  ]);

  const filteredRef = useRef<WaterIssue[]>(filteredReports);
  filteredRef.current = filteredReports;

  const analytics = useMemo(() => {
    const total = filteredReports.length;

    const high = filteredReports.filter(
      (r) => r.finalPriority === 'HIGH' && r.status !== 'RESOLVED'
    ).length;

    const medium = filteredReports.filter(
      (r) => r.finalPriority === 'MEDIUM' && r.status !== 'RESOLVED'
    ).length;

    const low = filteredReports.filter(
      (r) => r.finalPriority === 'LOW' && r.status !== 'RESOLVED'
    ).length;

    const unassigned = filteredReports.filter(
      (r) => !r.assignedTechnicianId && r.status !== 'RESOLVED'
    ).length;

    return { total, high, medium, low, unassigned };
  }, [filteredReports]);

  const buildPopupElement = useCallback((report: WaterIssue) => {
    const isResolved = report.status === 'RESOLVED';

    const markerColor = isResolved
      ? PRIORITY_COLORS.RESOLVED
      : PRIORITY_COLORS[report.finalPriority];

    const popupNode = document.createElement('div');

    popupNode.style.padding = '14px';
    popupNode.style.fontFamily = "'DM Sans', sans-serif";

    popupNode.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px;">
        <span style="font-family:'JetBrains Mono',monospace;font-size:11px;font-weight:700;color:#071B2B;">
          ${report.id}
        </span>

        <span style="font-size:10px;font-weight:700;padding:2px 7px;border-radius:4px;color:#FFFFFF;background:${markerColor};">
          ${isResolved ? 'RESOLVED' : report.finalPriority}
        </span>
      </div>

      <div style="font-family:'Plus Jakarta Sans',sans-serif;font-weight:700;font-size:13px;color:#071B2B;">
        ${CATEGORY_LABELS[report.category]}
      </div>

      <div style="font-size:12px;color:#152D3C;margin-top:4px;line-height:1.4;">
        ${report.description.slice(0, 110)}${report.description.length > 110 ? '…' : ''}
      </div>

      <div style="margin-top:8px;padding-top:8px;border-top:1px solid #E2E8F0;font-size:11px;color:#475569;display:grid;gap:3px;">
        <div><strong>Address:</strong> ${report.address}</div>
        <div style="font-family:'JetBrains Mono',monospace;">
          <strong>Coords:</strong> ${report.latitude.toFixed(5)}, ${report.longitude.toFixed(5)}
        </div>
        <div><strong>Reporter:</strong> ${report.reporterName} · ${new Date(report.submittedAt).toLocaleDateString()}</div>
        <div><strong>Suggested / Final:</strong> ${report.suggestedPriority} / ${report.finalPriority}</div>
        <div><strong>Status:</strong> ${STATUS_LABELS[report.status]}</div>
        <div>
          <strong>Technician:</strong>
          ${report.assignedTechnicianName || 'Unassigned'}
          ${report.workOrderId ? ` (${report.workOrderId})` : ''}
        </div>
      </div>

      <div style="margin-top:10px;display:grid;grid-template-columns:1fr 1fr;gap:6px;">
        <button data-action="details" style="padding:6px 8px;border-radius:6px;background:#071B2B;color:#fff;font-size:11px;font-weight:600;border:none;cursor:pointer;">
          View Full Details
        </button>

        <button data-action="priority" style="padding:6px 8px;border-radius:6px;background:#F4F8FB;color:#071B2B;font-size:11px;font-weight:600;border:1px solid #CBD5E1;cursor:pointer;">
          Change Priority
        </button>

        <button data-action="assign" style="padding:6px 8px;border-radius:6px;background:#00B4D8;color:#071B2B;font-size:11px;font-weight:700;border:none;cursor:pointer;">
          Assign Technician
        </button>

        <button data-action="timeline" style="padding:6px 8px;border-radius:6px;background:#F4F8FB;color:#071B2B;font-size:11px;font-weight:600;border:1px solid #CBD5E1;cursor:pointer;">
          View Timeline
        </button>
      </div>
    `;

    popupNode.querySelector('[data-action="details"]')?.addEventListener('click', () => {
      callbacksRef.current.onViewDetails(report);
    });

    popupNode.querySelector('[data-action="priority"]')?.addEventListener('click', () => {
      callbacksRef.current.onChangePriority(report);
    });

    popupNode.querySelector('[data-action="assign"]')?.addEventListener('click', () => {
      callbacksRef.current.onAssignTechnician(report);
    });

    popupNode.querySelector('[data-action="timeline"]')?.addEventListener('click', () => {
      callbacksRef.current.onViewTimeline(report);
    });

    return popupNode;
  }, []);

  const renderMarkers = useCallback(() => {
    const map = mapRef.current;
    const layerGroup = layerGroupRef.current;

    if (!map || !layerGroup) return;

    layerGroup.clearLayers();

    const currentZoom = map.getZoom();
    const items = filteredRef.current;

    const clusters: {
      centerLat: number;
      centerLng: number;
      members: WaterIssue[];
    }[] = [];

    const clusterRadiusPx = currentZoom >= 16 ? 12 : 42;

    items.forEach((report) => {
      const pt = map.latLngToContainerPoint([
        report.latitude,
        report.longitude,
      ]);

      let matchedCluster:
        | (typeof clusters)[number]
        | undefined;

      for (const c of clusters) {
        const cPt = map.latLngToContainerPoint([
          c.centerLat,
          c.centerLng,
        ]);

        const dist = Math.hypot(pt.x - cPt.x, pt.y - cPt.y);

        if (dist <= clusterRadiusPx) {
          matchedCluster = c;
          break;
        }
      }

      if (matchedCluster) {
        matchedCluster.members.push(report);

        const len = matchedCluster.members.length;

        matchedCluster.centerLat =
          matchedCluster.members.reduce((acc, m) => acc + m.latitude, 0) / len;

        matchedCluster.centerLng =
          matchedCluster.members.reduce((acc, m) => acc + m.longitude, 0) / len;
      } else {
        clusters.push({
          centerLat: report.latitude,
          centerLng: report.longitude,
          members: [report],
        });
      }
    });

    clusters.forEach((cluster) => {
      if (cluster.members.length === 1) {
        const report = cluster.members[0];

        const isResolved = report.status === 'RESOLVED';

        const markerColor = isResolved
          ? PRIORITY_COLORS.RESOLVED
          : PRIORITY_COLORS[report.finalPriority];

        const showPulse = !isResolved && report.finalPriority === 'HIGH';

        const icon = L.divIcon({
          className: 'aquanova-marker-wrapper',
          html: `<div class="aquanova-marker-pin" style="background-color:${markerColor};">${
            showPulse ? '<span class="aquanova-marker-pulse"></span>' : ''
          }</div>`,
          iconSize: [24, 24],
          iconAnchor: [12, 12],
        });

        const marker = L.marker(
          [report.latitude, report.longitude],
          { icon }
        );

        marker.bindPopup(buildPopupElement(report));
        layerGroup.addLayer(marker);
      } else {
        const hasHigh = cluster.members.some(
          (m) => m.finalPriority === 'HIGH' && m.status !== 'RESOLVED'
        );

        const icon = L.divIcon({
          className: 'aquanova-cluster-icon',
          html: `<div class="aquanova-cluster-badge ${hasHigh ? 'has-high' : ''}">${cluster.members.length}</div>`,
          iconSize: [38, 38],
          iconAnchor: [19, 19],
        });

        const clusterMarker = L.marker(
          [cluster.centerLat, cluster.centerLng],
          { icon }
        );

        const listNode = document.createElement('div');

        listNode.style.padding = '12px';
        listNode.style.fontFamily = "'DM Sans', sans-serif";

        listNode.innerHTML = `
          <div style="font-family:'Plus Jakarta Sans',sans-serif;font-weight:700;font-size:13px;color:#071B2B;margin-bottom:6px;">
            Recurring Issue Cluster (${cluster.members.length} reports)
          </div>

          <div style="display:grid;gap:6px;max-height:170px;overflow-y:auto;">
            ${cluster.members
              .map(
                (m) => `
              <button data-report="${m.id}" style="text-align:left;padding:6px 8px;border-radius:6px;border:1px solid #DCE6EE;background:#F4F8FB;cursor:pointer;font-size:11px;">
                <strong style="font-family:'JetBrains Mono',monospace;color:#071B2B;">${m.id}</strong>
                <span style="color:#475569;"> · ${CATEGORY_LABELS[m.category]}</span>
                <div style="color:#64748B;font-size:10px;margin-top:2px;">${m.address}</div>
              </button>
            `
              )
              .join('')}
          </div>

          <button data-zoom-cluster="true" style="margin-top:8px;width:100%;padding:6px;border-radius:6px;background:#071B2B;color:#fff;font-size:11px;font-weight:600;border:none;cursor:pointer;">
            Zoom In to Expand Markers
          </button>
        `;

        listNode.querySelectorAll('[data-report]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const id = btn.getAttribute('data-report');

            const target = cluster.members.find((m) => m.id === id);

            if (target) {
              callbacksRef.current.onViewDetails(target);
            }
          });
        });

        listNode.querySelector('[data-zoom-cluster]')?.addEventListener('click', () => {
          map.setView(
            [cluster.centerLat, cluster.centerLng],
            Math.min(17, currentZoom + 2)
          );
        });

        clusterMarker.bindPopup(listNode);
        layerGroup.addLayer(clusterMarker);
      }
    });
  }, [buildPopupElement]);

  // Initialize Leaflet Map - Vijayawada
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [16.5062, 80.6480],
      zoom: 13,
      zoomControl: false,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    const layerGroup = L.layerGroup().addTo(map);

    mapRef.current = map;
    layerGroupRef.current = layerGroup;

    map.on('zoomend', renderMarkers);

    setTimeout(() => {
      map.invalidateSize();
      renderMarkers();
    }, 150);

    return () => {
      map.off('zoomend', renderMarkers);
      map.remove();

      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, [renderMarkers]);

  // Re-render markers whenever filteredReports changes
  useEffect(() => {
    renderMarkers();
  }, [filteredReports, renderMarkers]);

  const handleSearchFocus = (e: React.FormEvent) => {
    e.preventDefault();

    if (filteredReports.length > 0 && mapRef.current) {
      const first = filteredReports[0];

      mapRef.current.setView(
        [first.latitude, first.longitude],
        15
      );
    }
  };

  const toggleFullscreen = () => {
    setIsFullscreen((prev) => {
      const next = !prev;

      setTimeout(() => {
        mapRef.current?.invalidateSize();
        renderMarkers();
      }, 200);

      return next;
    });
  };

  const resetFilters = () => {
    setQuickSegment('ALL');
    setCategoryFilter('ALL');
    setAreaFilter('ALL');
    setTechFilter('ALL');
    setDateFrom('');
    setDateTo('');
    setLocationQuery('');

    mapRef.current?.setView(
      [16.5062, 80.6480],
      13
    );
  };

  return (
    <div
      className={`space-y-4 ${
        isFullscreen
          ? 'fixed inset-0 z-[9000] bg-[#F4F8FB] p-4 sm:p-6 overflow-y-auto'
          : ''
      }`}
    >
      {/* Analytics Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <div className="bg-white border border-[#DCE6EE] rounded-xl p-4">
          <p className="text-xs text-slate-500">Total Issues Shown</p>
          <p className="font-mono text-2xl font-bold text-[#071B2B] mt-1 tabular-nums">
            {analytics.total}
          </p>
        </div>

        <div className="bg-white border border-[#DCE6EE] rounded-xl p-4">
          <p className="text-xs text-slate-500">High Priority Issues</p>
          <p className="font-mono text-2xl font-bold text-[#DC2626] mt-1 tabular-nums">
            {analytics.high}
          </p>
        </div>

        <div className="bg-white border border-[#DCE6EE] rounded-xl p-4">
          <p className="text-xs text-slate-500">Medium Priority Issues</p>
          <p className="font-mono text-2xl font-bold text-[#F59E0B] mt-1 tabular-nums">
            {analytics.medium}
          </p>
        </div>

        <div className="bg-white border border-[#DCE6EE] rounded-xl p-4">
          <p className="text-xs text-slate-500">Low Priority Issues</p>
          <p className="font-mono text-2xl font-bold text-[#16A34A] mt-1 tabular-nums">
            {analytics.low}
          </p>
        </div>

        <div className="bg-white border border-[#DCE6EE] rounded-xl p-4 col-span-2 sm:col-span-1">
          <p className="text-xs text-slate-500">Unassigned Issues</p>
          <p className="font-mono text-2xl font-bold text-[#0284C7] mt-1 tabular-nums">
            {analytics.unassigned}
          </p>
        </div>
      </div>

      {/* Map Filters Toolbar */}
      <div className="bg-white border border-[#DCE6EE] rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#F4F8FB] rounded-lg border border-[#DCE6EE]">
            {(
              [
                ['ALL', 'All Issues'],
                ['HIGH', 'High Priority'],
                ['MEDIUM', 'Medium Priority'],
                ['LOW', 'Low Priority'],
                ['UNASSIGNED', 'Unassigned'],
                ['ASSIGNED', 'Assigned'],
                ['IN_PROGRESS', 'In Progress'],
                ['RESOLVED', 'Resolved'],
              ] as [QuickSegment, string][]
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setQuickSegment(key)}
                className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  quickSegment === key
                    ? 'bg-[#071B2B] text-white'
                    : 'text-[#152D3C] hover:bg-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DCE6EE] text-xs font-semibold text-[#152D3C] hover:bg-[#F4F8FB] whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Map</span>
            </button>

            <button
              type="button"
              onClick={toggleFullscreen}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#071B2B] text-white text-xs font-semibold hover:bg-[#102C40] whitespace-nowrap"
            >
              {isFullscreen ? (
                <>
                  <Minimize2 className="w-3.5 h-3.5" />
                  <span>Exit Fullscreen</span>
                </>
              ) : (
                <>
                  <Maximize2 className="w-3.5 h-3.5" />
                  <span>Fullscreen</span>
                </>
              )}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
          <form onSubmit={handleSearchFocus} className="relative lg:col-span-2">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />

            <input
              type="text"
              value={locationQuery}
              onChange={(e) => setLocationQuery(e.target.value)}
              placeholder="Search street, ward, or Report ID..."
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-[#DCE6EE] text-xs focus:outline-none focus:ring-2 focus:ring-[#00B4D8]"
            />
          </form>

          <select
            value={categoryFilter}
            onChange={(e) =>
              setCategoryFilter(e.target.value as IssueCategory | 'ALL')
            }
            className="px-3 py-2 rounded-lg border border-[#DCE6EE] text-xs bg-white"
          >
            <option value="ALL">All Categories</option>

            {(Object.keys(CATEGORY_LABELS) as IssueCategory[]).map((c) => (
              <option key={c} value={c}>
                {CATEGORY_LABELS[c]}
              </option>
            ))}
          </select>

          <select
            value={areaFilter}
            onChange={(e) => setAreaFilter(e.target.value)}
            className="px-3 py-2 rounded-lg border border-[#DCE6EE] text-xs bg-white"
          >
            <option value="ALL">All Municipal Wards</option>

            {MUNICIPAL_AREAS.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>

          <select
            value={techFilter}
            onChange={(e) => setTechFilter(e.target.value)}
            className="px-3 py-2 rounded-lg border border-[#DCE6EE] text-xs bg-white"
          >
            <option value="ALL">All Technicians</option>

            {technicians.map((t) => (
              <option key={t.id} value={t.id}>
                {t.fullName}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1.5">
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              title="From date"
              className="w-1/2 px-2 py-2 rounded-lg border border-[#DCE6EE] text-[11px] font-mono"
            />

            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              title="To date"
              className="w-1/2 px-2 py-2 rounded-lg border border-[#DCE6EE] text-[11px] font-mono"
            />
          </div>
        </div>
      </div>

      {/* Interactive Leaflet Map */}
      <div className="bg-white border border-[#DCE6EE] rounded-xl overflow-hidden relative">
        <div
          ref={mapContainerRef}
          className={`w-full z-0 ${
            isFullscreen ? 'h-[calc(100vh-290px)]' : 'h-[540px]'
          }`}
        />

        {/* Custom Zoom Controls */}
        <div className="absolute top-3 right-3 z-[400] flex flex-col bg-white border border-[#DCE6EE] rounded-lg shadow-md overflow-hidden">
          <button
            type="button"
            onClick={() => mapRef.current?.zoomIn()}
            className="p-2 hover:bg-[#F4F8FB] border-b border-[#DCE6EE] text-[#071B2B]"
            aria-label="Zoom in"
          >
            <Plus className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => mapRef.current?.zoomOut()}
            className="p-2 hover:bg-[#F4F8FB] text-[#071B2B]"
            aria-label="Zoom out"
          >
            <Minus className="w-4 h-4" />
          </button>
        </div>

        {/* Map Legend */}
        <div className="bg-white/95 border-t border-[#DCE6EE] px-4 py-3 flex flex-wrap items-center justify-between gap-4 text-xs">
          <div className="flex flex-wrap items-center gap-5">
            <span className="font-semibold text-[#071B2B]">
              Map Priority Legend:
            </span>

            <span className="inline-flex items-center gap-1.5 font-medium text-[#152D3C]">
              <span className="w-3 h-3 rounded-full bg-[#DC2626] border border-white shadow-sm" />
              <span>Red = High Priority</span>
            </span>

            <span className="inline-flex items-center gap-1.5 font-medium text-[#152D3C]">
              <span className="w-3 h-3 rounded-full bg-[#F59E0B] border border-white shadow-sm" />
              <span>Orange = Medium Priority</span>
            </span>

            <span className="inline-flex items-center gap-1.5 font-medium text-[#152D3C]">
              <span className="w-3 h-3 rounded-full bg-[#16A34A] border border-white shadow-sm" />
              <span>Green = Low Priority</span>
            </span>

            <span className="inline-flex items-center gap-1.5 font-medium text-[#152D3C]">
              <span className="w-3 h-3 rounded-full bg-[#2563EB] border border-white shadow-sm" />
              <span>Blue = Resolved</span>
            </span>
          </div>

          <span className="font-mono text-xs text-slate-600">
            Active Markers Displayed: <strong>{filteredReports.length}</strong>
          </span>
        </div>
      </div>
    </div>
  );
};
