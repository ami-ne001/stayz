'use client';

/**
 * LeafletMap — reusable Leaflet/OpenStreetMap wrapper with interactive price badges,
 * rich card popups, fit-bounds, and two-way hover link.
 *
 * Must be imported with `dynamic(..., { ssr: false })` because Leaflet requires `window`.
 */

import { useEffect, useRef } from 'react';
import 'leaflet/dist/leaflet.css';

export interface MapMarker {
  id?: number;
  lat: number;
  lon: number;
  price?: number;
  /** Popup HTML content (optional fallback) */
  popup?: string;
  /** If provided, renders a rich card popup */
  cardData?: {
    id: number;
    title: string;
    photoUrl?: string;
    pricePerNight: number;
    averageRating?: number | null;
    city: string;
    href?: string;
  };
}

interface LeafletMapProps {
  center: [number, number];
  zoom?: number;
  markers?: MapMarker[];
  className?: string;
  scrollWheelZoom?: boolean;
  hoveredId?: number | null;
  onMarkerHover?: (id: number | null) => void;
  autoFitBounds?: boolean;
  /** Called when a card-marker popup's "View" button is clicked */
  onCardClick?: (id: number) => void;
}

function createPriceIcon(L: any, price: number, isHovered: boolean) {
  const formattedPrice = `$${Math.round(price)}`;
  return L.divIcon({
    className: 'stayz-price-pin-marker',
    html: `
      <div style="
        background: ${isHovered ? '#E8A838' : '#6E1E2A'};
        color: ${isHovered ? '#1E1E1E' : '#FFFFFF'};
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        font-size: ${isHovered ? '13px' : '12px'};
        font-weight: 800;
        padding: ${isHovered ? '4px 10px' : '3px 8px'};
        border-radius: 9999px;
        border: 2px solid #FFFFFF;
        box-shadow: 0 ${isHovered ? '4px 12px' : '2px 6px'} rgba(0,0,0, ${isHovered ? '0.35' : '0.22'});
        transform: ${isHovered ? 'scale(1.12)' : 'scale(1)'};
        transition: all 0.15s ease-out;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        white-space: nowrap;
        user-select: none;
      ">
        ${formattedPrice}
      </div>
    `,
    iconSize: [isHovered ? 64 : 56, 28],
    iconAnchor: [isHovered ? 32 : 28, 14],
    popupAnchor: [0, -16],
  });
}

function createBurgundyPin(L: any, isHovered: boolean) {
  return L.divIcon({
    className: 'stayz-burgundy-pin-marker',
    html: `
      <div style="
        width: 36px; height: 36px;
        background: ${isHovered ? '#E8A838' : '#6E1E2A'};
        border: 3px solid #fff;
        border-radius: 50% 50% 50% 0;
        transform: rotate(-45deg) ${isHovered ? 'scale(1.15)' : 'scale(1)'};
        box-shadow: 0 3px 8px rgba(0,0,0,0.35);
        transition: all 0.15s ease-out;
        cursor: pointer;
      "></div>
    `,
    iconSize: [36, 36],
    iconAnchor: [18, 36],
    popupAnchor: [0, -38],
  });
}

function createPopupContent(d: NonNullable<MapMarker['cardData']>) {
  const stars =
    d.averageRating != null
      ? `<span style="color:#E8A838;margin-right:2px">★</span><span style="font-weight:700">${d.averageRating.toFixed(2)}</span>`
      : '';
  return `
    <div style="width:200px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;margin:-2px">
      ${
        d.photoUrl
          ? `<div style="width:100%;height:110px;border-radius:10px;overflow:hidden;margin-bottom:8px">
              <img src="${d.photoUrl}" alt="" style="width:100%;height:100%;object-fit:cover" />
            </div>`
          : ''
      }
      <div style="font-size:13px;font-weight:700;color:#1E1E1E;line-height:1.25;margin-bottom:3px;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical">
        ${d.title}
      </div>
      <div style="font-size:11px;color:#777;margin-bottom:8px">${d.city}</div>
      <div style="display:flex;align-items:center;justify-content:space-between;border-top:1px solid #F0EDE9;padding-top:7px">
        <div>
          <span style="font-size:14px;font-weight:800;color:#1E1E1E">$${Math.round(d.pricePerNight)}</span>
          <span style="font-size:11px;color:#888"> / night</span>
        </div>
        ${stars ? `<div style="font-size:11px;display:flex;align-items:center">${stars}</div>` : ''}
      </div>
      <a href="${d.href || `/accommodations/${d.id}`}" style="display:block;margin-top:8px;padding:6px 0;background:#6E1E2A;color:#FFFFFF;text-align:center;border-radius:8px;font-size:12px;font-weight:700;text-decoration:none">
        View Stay
      </a>
    </div>
  `;
}

export function LeafletMap({
  center,
  zoom = 14,
  markers = [],
  className = 'w-full h-72 rounded-2xl',
  scrollWheelZoom = false,
  hoveredId = null,
  onMarkerHover,
  autoFitBounds = false,
}: LeafletMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const markersLayerRef = useRef<any>(null);
  const markerMapRef = useRef<Map<number, { marker: any; data: MapMarker }>>(new Map());

  // Function to populate markers
  const addMarkersToLayer = (L: any, layerGroup: any, items: MapMarker[], currentHoveredId: number | null) => {
    markerMapRef.current.clear();

    items.forEach((m, idx) => {
      const markerId = m.id ?? m.cardData?.id ?? idx;
      const isHovered = currentHoveredId != null && markerId === currentHoveredId;
      const price = m.price ?? m.cardData?.pricePerNight;

      const icon =
        price != null
          ? createPriceIcon(L, price, isHovered)
          : createBurgundyPin(L, isHovered);

      const marker = L.marker([m.lat, m.lon], {
        icon,
        zIndexOffset: isHovered ? 1000 : 0,
      }).addTo(layerGroup);

      markerMapRef.current.set(markerId, { marker, data: m });

      // Hover events
      if (onMarkerHover) {
        marker.on('mouseover', () => onMarkerHover(markerId));
        marker.on('mouseout', () => onMarkerHover(null));
      }

      // Popups
      if (m.cardData) {
        marker.bindPopup(createPopupContent(m.cardData), {
          maxWidth: 220,
          className: 'stayz-leaflet-popup',
        });
      } else if (m.popup) {
        marker.bindPopup(m.popup);
      }
    });

    // Auto-fit bounds if requested and we have valid markers
    if (autoFitBounds && items.length > 0 && mapRef.current) {
      const validMarkers = items.filter((m) => !isNaN(m.lat) && !isNaN(m.lon));
      if (validMarkers.length > 1) {
        const bounds = L.latLngBounds(validMarkers.map((m) => [m.lat, m.lon]));
        mapRef.current.fitBounds(bounds, { padding: [40, 40], maxZoom: 15 });
      } else if (validMarkers.length === 1) {
        mapRef.current.setView([validMarkers[0].lat, validMarkers[0].lon], 13);
      }
    }
  };

  // Main map initialization
  useEffect(() => {
    let isMounted = true;
    const container = containerRef.current;
    if (!container) return;

    import('leaflet').then((L) => {
      if (!isMounted || !containerRef.current) return;

      // Clean existing instance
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
      addMarkersToLayer(L, layerGroup, markers, hoveredId);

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
    if (mapRef.current && !autoFitBounds) {
      mapRef.current.setView(center, zoom);
    }
  }, [center, zoom, autoFitBounds]);

  // Update markers when markers array changes
  useEffect(() => {
    if (!mapRef.current || !markersLayerRef.current) return;
    import('leaflet').then((L) => {
      if (!mapRef.current || !markersLayerRef.current) return;
      markersLayerRef.current.clearLayers();
      addMarkersToLayer(L, markersLayerRef.current, markers, hoveredId);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [markers, autoFitBounds]);

  // Dynamically update hover state on pins without destroying popups
  useEffect(() => {
    if (!mapRef.current) return;
    import('leaflet').then((L) => {
      markerMapRef.current.forEach((entry, id) => {
        const isHovered = hoveredId === id;
        const marker = entry.marker;
        const data = entry.data;
        const price = data.price ?? data.cardData?.pricePerNight;

        if (price != null) {
          marker.setIcon(createPriceIcon(L, price, isHovered));
        } else {
          marker.setIcon(createBurgundyPin(L, isHovered));
        }

        marker.setZIndexOffset(isHovered ? 1000 : 0);
      });
    });
  }, [hoveredId]);

  // Watch container size changes (e.g. split view <-> fullscreen toggle) and invalidate size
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

  return <div ref={containerRef} className={`relative isolate ${className}`} />;
}
