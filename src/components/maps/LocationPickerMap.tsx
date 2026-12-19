
import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import { LocateFixed } from 'lucide-react';

interface LocationPickerMapProps {
  latitude: number;
  longitude: number;
  onChange: (lat: number, lng: number) => void;
  onAddressChange?: (address: string) => void;
  heightClass?: string;
}

const VIJAYAWADA_LAT = 16.5062;
const VIJAYAWADA_LNG = 80.6480;

const isOldSeattleLocation = (lat: number, lng: number) =>
  Math.abs(lat - 47.6042) < 0.001 &&
  Math.abs(lng + 122.3395) < 0.001;

export const LocationPickerMap: React.FC<LocationPickerMapProps> = ({
  latitude,
  longitude,
  onChange,
  onAddressChange,
  heightClass = 'h-72',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const onChangeRef = useRef(onChange);
  const onAddressChangeRef = useRef(onAddressChange);

  onChangeRef.current = onChange;
  onAddressChangeRef.current = onAddressChange;

  const initialLat = isOldSeattleLocation(latitude, longitude)
    ? VIJAYAWADA_LAT
    : latitude;

  const initialLng = isOldSeattleLocation(latitude, longitude)
    ? VIJAYAWADA_LNG
    : longitude;

  const fetchAddress = async (lat: number, lng: number) => {
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}`,
        {
          headers: {
            Accept: 'application/json',
          },
        }
      );

      if (!response.ok) {
        throw new Error('Address lookup failed');
      }

      const data = await response.json();

      if (data.display_name) {
        onAddressChangeRef.current?.(data.display_name);
      } else {
        onAddressChangeRef.current?.('');
      }
    } catch (error) {
      console.error('Reverse geocoding error:', error);
      alert('Unable to fetch address. Please enter it manually.');
    }
  };

  const updateLocation = (lat: number, lng: number) => {
    const roundedLat = Number(lat.toFixed(6));
    const roundedLng = Number(lng.toFixed(6));

    markerRef.current?.setLatLng([roundedLat, roundedLng]);
    mapRef.current?.setView([roundedLat, roundedLng], 16);

    onChangeRef.current(roundedLat, roundedLng);
    fetchAddress(roundedLat, roundedLng);
  };

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [initialLat, initialLng],
      zoom: 14,
      scrollWheelZoom: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    const pinIcon = L.divIcon({
      className: 'aquanova-marker-wrapper',
      html: `<div class="aquanova-marker-pin" style="background-color:#00B4D8;"></div>`,
      iconSize: [24, 24],
      iconAnchor: [12, 12],
    });

    const marker = L.marker([initialLat, initialLng], {
      draggable: true,
      icon: pinIcon,
    }).addTo(map);

    marker.on('dragend', () => {
      const position = marker.getLatLng();
      updateLocation(position.lat, position.lng);
    });

    map.on('click', (event: L.LeafletMouseEvent) => {
      updateLocation(event.latlng.lat, event.latlng.lng);
    });

    mapRef.current = map;
    markerRef.current = marker;

    if (isOldSeattleLocation(latitude, longitude)) {
      onChangeRef.current(VIJAYAWADA_LAT, VIJAYAWADA_LNG);
    }

    setTimeout(() => map.invalidateSize(), 150);

    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!mapRef.current || !markerRef.current) return;

    const lat = isOldSeattleLocation(latitude, longitude)
      ? VIJAYAWADA_LAT
      : latitude;

    const lng = isOldSeattleLocation(latitude, longitude)
      ? VIJAYAWADA_LNG
      : longitude;

    const current = markerRef.current.getLatLng();

    if (
      Math.abs(current.lat - lat) > 0.000001 ||
      Math.abs(current.lng - lng) > 0.000001
    ) {
      markerRef.current.setLatLng([lat, lng]);
      mapRef.current.setView([lat, lng], 14);
    }
  }, [latitude, longitude]);

  const handleCurrentLocation = () => {
    if (!navigator.geolocation) {
      alert('Geolocation is not supported by your browser.');
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        updateLocation(
          position.coords.latitude,
          position.coords.longitude
        );
      },
      (error) => {
        console.error(error);
        alert('Please allow location permission in your browser.');
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      }
    );
  };

  return (
    <div className="rounded-xl overflow-hidden border border-[#DCE6EE] relative">
      <div className="absolute top-3 right-3 z-[1000]">
        <button
          type="button"
          onClick={handleCurrentLocation}
          className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-white shadow-md border border-[#DCE6EE] text-xs font-semibold text-[#071B2B] hover:bg-[#F4F8FB]"
        >
          <LocateFixed className="w-4 h-4 text-[#00B4D8]" />
          Use My Location
        </button>
      </div>

      <div
        ref={containerRef}
        className={`w-full ${heightClass} z-0`}
      />

      <div className="bg-white/95 border-t border-[#DCE6EE] px-3 py-2 text-xs text-[#152D3C]/80 flex flex-wrap items-center justify-between gap-2">
        <span>
          Click anywhere on the map or drag the blue pin to pinpoint the leak.
        </span>

        <span className="font-mono text-[11px] text-[#071B2B]">
          {latitude.toFixed(5)}, {longitude.toFixed(5)}
        </span>
      </div>
    </div>
  );
};
