'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import 'leaflet/dist/leaflet.css';
import { Crosshair, MapPin } from 'lucide-react';

export interface LocationPickerMapProps {
  latitude?: number;
  longitude?: number;
  onLocationSelect: (coords: { lat: number; lon: number }) => void;
  className?: string;
  defaultCenter?: [number, number];
  defaultZoom?: number;
  flyTrigger?: number;
}

function createPickerIcon(L: any) {
  return L.divIcon({
    className: 'stayz-picker-pin-wrapper',
    html: `
      <div style="position: relative; width: 38px; height: 46px; cursor: grab;">
        <div style="
          width: 34px;
          height: 34px;
          margin: 0 auto;
          background: #6E1E2A;
          border: 3px solid #FFFFFF;
          border-radius: 50% 50% 50% 0;
          transform: rotate(-45deg);
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 4px 12px rgba(0,0,0,0.35);
        ">
          <div style="
            width: 10px;
            height: 10px;
            border-radius: 50%;
            background: #E8A838;
            border: 2px solid #FFFFFF;
            transform: rotate(45deg);
          "></div>
        </div>
        <div style="
          position: absolute;
          bottom: 1px;
          left: 50%;
          transform: translateX(-50%);
          width: 8px;
          height: 3px;
          background: rgba(0,0,0,0.4);
          border-radius: 50%;
        "></div>
      </div>
    `,
    iconSize: [38, 46],
    iconAnchor: [19, 44],
    popupAnchor: [0, -42],
  });
}

export function LocationPickerMap({
  latitude,
  longitude,
  onLocationSelect,
  className = 'w-full h-80 rounded-2xl',
  defaultCenter = [31.7917, -7.0926], // Default center (Morocco)
  defaultZoom = 6,
  flyTrigger,
}: LocationPickerMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const markerRef = useRef<any>(null);
  const LRef = useRef<any>(null);
  const isInternalActionRef = useRef(false);
  const [hasPin, setHasPin] = useState(latitude != null && longitude != null);

  // Keep onLocationSelect stable
  const onLocationSelectRef = useRef(onLocationSelect);
  useEffect(() => {
    onLocationSelectRef.current = onLocationSelect;
  }, [onLocationSelect]);

  // Initialize Map
  useEffect(() => {
    let isMounted = true;
    const container = containerRef.current;
    if (!container) return;

    import('leaflet').then((L) => {
      if (!isMounted || !containerRef.current) return;
      LRef.current = L;

      // Clean existing instance
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
      if ((containerRef.current as any)._leaflet_id) {
        delete (containerRef.current as any)._leaflet_id;
        containerRef.current.innerHTML = '';
      }

      const initialCenter: [number, number] =
        latitude != null && longitude != null
          ? [latitude, longitude]
          : defaultCenter;
      const initialZoom = latitude != null && longitude != null ? 15 : defaultZoom;

      const map = L.map(containerRef.current, {
        center: initialCenter,
        zoom: initialZoom,
        scrollWheelZoom: true,
        zoomControl: true,
        attributionControl: true,
      });
      mapRef.current = map;

      // OSM Tiles
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution:
          '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 19,
      }).addTo(map);

      // Create pin if coords are present
      if (latitude != null && longitude != null) {
        const marker = L.marker([latitude, longitude], {
          icon: createPickerIcon(L),
          draggable: true,
          zIndexOffset: 1000,
        }).addTo(map);

        marker.on('dragend', () => {
          isInternalActionRef.current = true;
          const pos = marker.getLatLng();
          onLocationSelectRef.current({ lat: pos.lat, lon: pos.lng });
        });

        markerRef.current = marker;
        setHasPin(true);
      }

      // Click on map to place or move pin
      map.on('click', (e: any) => {
        isInternalActionRef.current = true;
        const { lat, lng } = e.latlng;
        onLocationSelectRef.current({ lat, lon: lng });

        if (markerRef.current) {
          markerRef.current.setLatLng([lat, lng]);
        } else {
          const marker = L.marker([lat, lng], {
            icon: createPickerIcon(L),
            draggable: true,
            zIndexOffset: 1000,
          }).addTo(map);

          marker.on('dragend', () => {
            isInternalActionRef.current = true;
            const pos = marker.getLatLng();
            onLocationSelectRef.current({ lat: pos.lat, lon: pos.lng });
          });

          markerRef.current = marker;
        }
        setHasPin(true);
      });

      setTimeout(() => {
        if (isMounted && mapRef.current) {
          mapRef.current.invalidateSize();
        }
      }, 150);
    });

    return () => {
      isMounted = false;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
      if (containerRef.current && (containerRef.current as any)._leaflet_id) {
        delete (containerRef.current as any)._leaflet_id;
        containerRef.current.innerHTML = '';
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // When flyTrigger changes (e.g. from "Use current location"), immediately fly to coordinates
  useEffect(() => {
    if (flyTrigger && mapRef.current && latitude != null && longitude != null) {
      mapRef.current.flyTo([latitude, longitude], 16, { duration: 1.2 });
    }
  }, [flyTrigger, latitude, longitude]);

  // Sync marker position when props change (e.g. from external updates)
  useEffect(() => {
    if (!mapRef.current || !LRef.current) return;
    const L = LRef.current;
    const map = mapRef.current;

    if (latitude != null && longitude != null) {
      const isInternal = isInternalActionRef.current;
      isInternalActionRef.current = false;

      if (markerRef.current) {
        const currentPos = markerRef.current.getLatLng();
        // Only update if changed by more than ~1 meter to avoid jitter
        if (
          Math.abs(currentPos.lat - latitude) > 0.00001 ||
          Math.abs(currentPos.lng - longitude) > 0.00001
        ) {
          markerRef.current.setLatLng([latitude, longitude]);
        }
      } else {
        const marker = L.marker([latitude, longitude], {
          icon: createPickerIcon(L),
          draggable: true,
          zIndexOffset: 1000,
        }).addTo(map);

        marker.on('dragend', () => {
          isInternalActionRef.current = true;
          const pos = marker.getLatLng();
          onLocationSelectRef.current({ lat: pos.lat, lon: pos.lng });
        });

        markerRef.current = marker;
      }
      setHasPin(true);

      // If updated externally (e.g. initial set, geolocation, etc.), redirect/fly the map
      if (!isInternal) {
        map.flyTo([latitude, longitude], 16, { duration: 1.0 });
      }
    } else if (markerRef.current) {
      map.removeLayer(markerRef.current);
      markerRef.current = null;
      setHasPin(false);
    }
  }, [latitude, longitude]);

  // Center on pin button
  const handleRecenter = useCallback(() => {
    if (mapRef.current && latitude != null && longitude != null) {
      mapRef.current.flyTo([latitude, longitude], 16, { duration: 0.8 });
    }
  }, [latitude, longitude]);

  // Watch container resize
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const resizeObserver = new ResizeObserver(() => {
      if (mapRef.current) {
        mapRef.current.invalidateSize();
      }
    });

    resizeObserver.observe(container);
    return () => resizeObserver.disconnect();
  }, []);

  return (
    <div className="relative group">
      <div ref={containerRef} className={`relative isolate ${className}`} />

      {/* Recenter button (visible if pin placed) */}
      {hasPin && latitude != null && longitude != null && (
        <button
          type="button"
          onClick={handleRecenter}
          className="absolute bottom-4 right-4 z-[400] flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/95 backdrop-blur-xs text-stone-700 hover:text-burgundy hover:bg-white text-xs font-semibold shadow-md border border-stone-200/80 transition-all cursor-pointer"
          title="Center on Property Pin"
        >
          <Crosshair className="w-3.5 h-3.5 text-burgundy" />
          <span>Center on pin</span>
        </button>
      )}
    </div>
  );
}

