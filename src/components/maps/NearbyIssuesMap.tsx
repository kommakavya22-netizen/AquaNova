import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import {
  CATEGORY_LABELS,
  PRIORITY_COLORS,
  STATUS_LABELS,
  WaterIssue,
} from '../../types/aquanova';

interface NearbyIssuesMapProps {
  reports: WaterIssue[];
  heightClass?: string;
  onSelectReport?: (report: WaterIssue) => void;
}

export const NearbyIssuesMap: React.FC<NearbyIssuesMapProps> = ({
  reports,
  heightClass = 'h-80',
  onSelectReport,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.LayerGroup | null>(null);
  const onSelectRef = useRef(onSelectReport);
  onSelectRef.current = onSelectReport;

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [47.608, -122.334],
      zoom: 12,
      scrollWheelZoom: false,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    const layer = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerRef.current = layer;

    setTimeout(() => map.invalidateSize(), 150);

    return () => {
      map.remove();
      mapRef.current = null;
      layerRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!layerRef.current) return;
    layerRef.current.clearLayers();

    reports.forEach((r) => {
      const isResolved = r.status === 'RESOLVED';
      const color = isResolved ? PRIORITY_COLORS.RESOLVED : PRIORITY_COLORS[r.finalPriority];
      const icon = L.divIcon({
        className: 'aquanova-marker-wrapper',
        html: `<div class="aquanova-marker-pin" style="background-color:${color};"></div>`,
        iconSize: [24, 24],
        iconAnchor: [12, 12],
      });

      const marker = L.marker([r.latitude, r.longitude], { icon });
      marker.bindPopup(`
        <div style="padding:12px;font-family:'DM Sans',sans-serif;">
          <div style="font-family:'JetBrains Mono',monospace;font-size:11px;color:#0284C7;font-weight:600;">${r.id}</div>
          <div style="font-weight:700;font-size:13px;color:#071B2B;margin-top:2px;">${CATEGORY_LABELS[r.category]}</div>
          <div style="font-size:12px;color:#475569;margin-top:4px;">${r.address}</div>
          <div style="font-size:11px;margin-top:6px;color:#152D3C;">Status: <strong>${STATUS_LABELS[r.status]}</strong></div>
        </div>
      `);
      marker.on('click', () => {
        if (onSelectRef.current) onSelectRef.current(r);
      });
      layerRef.current?.addLayer(marker);
    });
  }, [reports]);

  return (
    <div className="rounded-xl overflow-hidden border border-[#DCE6EE]">
      <div ref={containerRef} className={`w-full ${heightClass} z-0`} />
    </div>
  );
};
