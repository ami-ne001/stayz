'use client';

/**
 * LeafletMap — reusable Leaflet/OpenStreetMap wrapper.
 *
 * Must be imported with `dynamic(..., { ssr: false })` because Leaflet
 * requires `window`.
 */

import { useEffect, useRef } from 'react';
import 'leaflet/dist/leaflet.css';

export interface MapMarker {
  lat: number;
  lon: number;
  /** Popup HTML content (optional) */
  popup?: string;
  /** If true, opens a custom card popup (used for search results) */
  cardData?: {
    id: number;
    title: string;
    photoUrl?: string;
    pricePerNight: number;
    averageRating?: number | null;
    city: string;
  };
}

interface LeafletMapProps {
  center: [number, number];
  zoom?: number;
  markers?: MapMarker[];
  className?: string;
  scrollWheelZoom?: boolean;
  /** Called when a card-marker popup's "View" button is clicked */
  onCardClick?: (id: number) => void;
}

export function LeafletMap({
  center,
  zoom = 14,
  markers = [],
  className = 'w-full h-72 rounded-2xl',
  scrollWheelZoom = false,
}: LeafletMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const markersLayerRef = useRef<any>(null);

  const addMarkersToLayer = (L: any, layerGroup: any, items: MapMarker[]) => {
    const burgundyIcon = L.divIcon({
      className: '',
      html: `
        <div style="
          width:36px;height:36px;
          background:#6E1E2A;
          border:3px solid #fff;
          border-radius:50% 50% 50% 0;
          transform:rotate(-45deg);
          box-shadow:0 2px 8px rgba(0,0,0,0.35);
        "></div>
      `,
      iconSize: [36, 36],
      iconAnchor: [18, 36],
      popupAnchor: [0, -38],
    });

    items.forEach((m) => {
      const marker = L.marker([m.lat, m.lon], { icon: burgundyIcon }).addTo(layerGroup);

      if (m.cardData) {
        const d = m.cardData;
        const stars =
          d.averageRating != null
            ? `<span style="color:#E8A838">★</span> ${d.averageRating.toFixed(1)}`
            : '';
        marker.bindPopup(
          `<div style="width:180px;font-family:sans-serif">
            ${
              d.photoUrl
                ? `<img src="${d.photoUrl}" style="width:100%;height:90px;object-fit:cover;border-radius:8px;margin-bottom:6px"/>`
                : ''
            }
            <div style="font-size:12px;font-weight:700;color:#1E1E1E;margin-bottom:2px;line-height:1.3">${d.title}</div>
            <div style="font-size:11px;color:#777">${d.city}</div>
            <div style="display:flex;align-items:center;justify-content:space-between;margin-top:6px">
              <span style="font-size:12px;font-weight:700;color:#1E1E1E">$${d.pricePerNight}<span style="font-weight:400;color:#999"> /night</span></span>
              <span style="font-size:11px">${stars}</span>
            </div>
            <a href="/accommodations/${d.id}" style="display:block;margin-top:8px;padding:5px;background:#6E1E2A;color:#fff;text-align:center;border-radius:8px;font-size:12px;font-weight:600;text-decoration:none">View</a>
          </div>`,
          { maxWidth: 200 }
        );
      } else if (m.popup) {
        marker.bindPopup(m.popup);
      }
    });
  };

  useEffect(() => {
    let isMounted = true;
    const container = containerRef.current;
    if (!container) return;

    import('leaflet').then((L) => {
      if (!isMounted || !containerRef.current) return;

      // If map already exists or container was already initialized by Leaflet (e.g. React StrictMode)
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
      if ((containerRef.current as any)._leaflet_id) {
        delete (containerRef.current as any)._leaflet_id;
        containerRef.current.innerHTML = '';
      }

      // Fix default marker icon paths broken by bundler
      delete (L.Icon.Default.prototype as any)._getIconUrl;
      L.Icon.Default.mergeOptions({
        iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
        iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
        shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
      });

      const map = L.map(containerRef.current, {
        center,
        zoom,
        scrollWheelZoom,
        zoomControl: true,
        attributionControl: true,
      });

      mapRef.current = map;

      // OSM tile layer
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution:
          '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 19,
      }).addTo(map);

      const layerGroup = L.layerGroup().addTo(map);
      markersLayerRef.current = layerGroup;
      addMarkersToLayer(L, layerGroup, markers);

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

  // Update center / zoom when props change
  useEffect(() => {
    if (mapRef.current) {
      mapRef.current.setView(center, zoom);
    }
  }, [center, zoom]);

  // Update markers when markers prop changes
  useEffect(() => {
    if (!mapRef.current || !markersLayerRef.current) return;
    import('leaflet').then((L) => {
      if (!mapRef.current || !markersLayerRef.current) return;
      markersLayerRef.current.clearLayers();
      addMarkersToLayer(L, markersLayerRef.current, markers);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [markers]);

  return <div ref={containerRef} className={className} />;
}
